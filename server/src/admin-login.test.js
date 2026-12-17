const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const crypto=require('node:crypto');
const {registerAdminLogin}=require('./admin-login');
const {createAdminAccess}=require('./admin-access');

function authenticatorCode(key, step) {
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bytes=[];
 let bits=0, buffer=0;
 for(const character of key){
  buffer=(buffer<<5)|alphabet.indexOf(character);bits+=5;
  if(bits>=8){bits-=8;bytes.push((buffer>>>bits)&255);}
 }
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
 const digest=crypto.createHmac('sha1',Buffer.from(bytes)).update(counter).digest();
 return String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1_000_000).padStart(6,'0');
}
test('admin login verifies email or authenticator, limits attempts, and prevents replay and lockout',async(t)=>{
 for (const key of ['SMTP_HOST','SMTP_USER','SMTP_PASS']) {
  const previous=process.env[key];
  process.env[key]='test';
  t.after(()=>{ if(previous===undefined) delete process.env[key]; else process.env[key]=previous; });
 }
 const account={_id:'test-admin',email:'admin@example.com',active:true,role:'super_admin',passwordHash:await bcrypt.hash('test-password',4)};
 const matches=q=>Object.entries(q).every(([k,v])=>k==='$or'?v.some(matches):v&&typeof v==='object'&&!(v instanceof Date)?Object.entries(v).every(([op,x])=>op==='$exists'?(account[k]!==undefined)===x:op==='$lte'?account[k]<=x:op==='$gt'?account[k]>x:op==='$lt'?account[k]<x:false):account[k]===v);
 const update=u=>{Object.assign(account,u.$set);for(const k in u.$unset)delete account[k];for(const k in u.$inc)account[k]=(account[k]||0)+u.$inc[k];};
 const db={findOne:async q=>matches(q)?{...account}:null,updateOne:async(q,u)=>{if(!matches(q))return{matchedCount:0,modifiedCount:0};update(u);return{matchedCount:1,modifiedCount:1};},findOneAndUpdate:async(q,u)=>{if(!matches(q))return null;const before={...account};update(u);return before;}};
 let mail;
 const app=express();app.use(express.json(),createAdminAccess(()=>db,'test-secret'));registerAdminLogin(app,()=>db,{jwtSecret:'test-secret'},['super_admin'],{super_admin:['*']},async m=>{mail=m;});
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const post=async(path,body,token)=>{const r=await fetch(`http://127.0.0.1:${server.address().port}/api/admin/${path}`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});return{status:r.status,...await r.json()};};
 try {
  assert.equal((await post('login',{email:account.email,password:'wrong'})).status,401);
  const start=await post('login',{email:account.email,password:'test-password'});assert.equal(start.status,200);assert.equal(start.data.token,undefined);
  const code=mail.text.match(/\b\d{6}\b/)[0],challengeId=start.data.challengeId;
  assert.equal(mail.to,account.email);assert.notEqual(account.loginCodeHash,code);
  assert.equal((await post('login',{email:account.email,password:'test-password'})).status,429);
  assert.equal((await post('verify-login-code',{challengeId,code:'000000'})).status,400);
  const success=await post('verify-login-code',{challengeId,code});assert.equal(jwt.verify(success.data.token,'test-secret').role,'admin');
  assert.equal((await post('verify-login-code',{challengeId,code})).status,400);
  delete account.loginCodeSentAt;
  const next=await post('login',{email:account.email,password:'test-password'});
  const nextCode=mail.text.match(/\b\d{6}\b/)[0];
  for(let i=0;i<5;i++)assert.equal((await post('verify-login-code',{challengeId:next.data.challengeId,code:'000000'})).status,400);
  assert.equal((await post('verify-login-code',{challengeId:next.data.challengeId,code:nextCode})).status,400);
  const setup=await post('security/setup',{password:'test-password'},success.data.token);
  assert.equal(setup.status,200);
  assert.match(setup.data.qr,/^data:image\/png;base64,/);
  assert.ok(!account.mfaSetupSecret.includes(setup.data.key));
  const step=Math.floor(Date.now()/30_000);
  const enabled=await post('security/confirm',{code:authenticatorCode(setup.data.key,step)},success.data.token);
  assert.deepEqual(enabled.data,{email:true,authenticator:true});
  assert.equal((await post('security/methods',{email:false,authenticator:true,password:'test-password'},success.data.token)).status,403);
  delete account.loginCodeSentAt;
  const previousMail=mail;
  const authenticator=await post('login',{email:account.email,password:'test-password'});
  assert.equal(authenticator.data.method,'authenticator');
  assert.equal(mail,previousMail);
  const currentCode=authenticatorCode(setup.data.key,step+1);
  const authenticated=await post('verify-login-code',{challengeId:authenticator.data.challengeId,code:currentCode});
  assert.equal(authenticated.status,200);
  const session=authenticated.data.token;
  assert.equal((await post('security/methods',{email:false,authenticator:false,password:'test-password'},session)).status,400);
  assert.equal((await post('security/methods',{email:false,authenticator:true,password:'test-password'},session)).status,200);
  delete account.loginCodeSentAt;
  assert.equal((await post('login',{email:account.email,password:'test-password',method:'email'})).status,400);
  const replay=await post('login',{email:account.email,password:'test-password'});
  assert.equal((await post('verify-login-code',{challengeId:replay.data.challengeId,code:currentCode})).status,400);
  account.loginCodeAttempts=0;account.loginCodeExpiresAt=new Date(0);
  assert.equal((await post('verify-login-code',{challengeId:next.data.challengeId,code:nextCode})).status,400);
  const switched=await post('security/methods',{email:true,authenticator:false,password:'test-password'},session);
  assert.equal(switched.status,200);
  assert.deepEqual(switched.data,{email:true,authenticator:false});
  assert.equal(account.mfaSecret,undefined);
  delete account.loginCodeSentAt;
  const emailLogin=await post('login',{email:account.email,password:'test-password'});
  assert.equal(emailLogin.data.method,'email');
 } finally {await new Promise(r=>server.close(r));}
});
