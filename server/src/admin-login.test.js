const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const {registerAdminLogin}=require('./admin-login');
test('admin login requires emailed, expiring, single-use code with attempt and resend limits',async()=>{
 const account={_id:'test-admin',email:'admin@example.com',active:true,role:'super_admin',passwordHash:await bcrypt.hash('test-password',4)};
 const matches=q=>Object.entries(q).every(([k,v])=>k==='$or'?v.some(matches):v&&typeof v==='object'&&!(v instanceof Date)?Object.entries(v).every(([op,x])=>op==='$exists'?(account[k]!==undefined)===x:op==='$lte'?account[k]<=x:op==='$gt'?account[k]>x:op==='$lt'?account[k]<x:false):account[k]===v);
 const update=u=>{Object.assign(account,u.$set);for(const k in u.$unset)delete account[k];for(const k in u.$inc)account[k]=(account[k]||0)+u.$inc[k];};
 const db={findOne:async q=>matches(q)?{...account}:null,updateOne:async(q,u)=>{if(!matches(q))return{modifiedCount:0};update(u);return{modifiedCount:1};},findOneAndUpdate:async(q,u)=>{if(!matches(q))return null;const before={...account};update(u);return before;}};
 let mail;
 const app=express();app.use(express.json());registerAdminLogin(app,()=>db,{jwtSecret:'test-secret'},['super_admin'],{super_admin:['*']},async m=>{mail=m;});
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const post=async(path,body)=>{const r=await fetch(`http://127.0.0.1:${server.address().port}/api/admin/${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return{status:r.status,...await r.json()};};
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
  account.loginCodeAttempts=0;account.loginCodeExpiresAt=new Date(0);
  assert.equal((await post('verify-login-code',{challengeId:next.data.challengeId,code:nextCode})).status,400);
 } finally {await new Promise(r=>server.close(r));}
});
