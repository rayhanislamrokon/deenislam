// Exercise the real desktop account UI against an isolated account fixture.
// No production accounts, passwords or emails are used or created.
const { app, BrowserWindow, protocol, session } = require('electron');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createAppHandler, DEFAULT_API } = require('./local-app.cjs');
app.setPath('userData',path.join(__dirname,'.runtime/auth-smoke'));
protocol.registerSchemesAsPrivileged([{scheme:'deen',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const timeout=setTimeout(()=>app.exit(1),45000);
app.whenReady().then(async()=>{
 const isolated=session.fromPartition('auth-ui-fixture');
 isolated.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*']},(_request,done)=>done({cancel:true}));
 const user={id:'auth-fixture',name:'Desktop Test',email:'desktop-test@example.invalid'};
 const calls=[];
 isolated.protocol.handle('deen',createAppHandler({root:path.join(__dirname,'renderer-dist'),apiBase:DEFAULT_API,fetchApi:async(url,options)=>{
  const route=new URL(url).pathname;
  if(['/api/auth/login','/api/auth/register'].includes(route)){
   const body=JSON.parse(options.body.toString());
   calls.push({route,body});
   if(body.password!=='FixturePass123!')return Response.json({message:'Incorrect email or password.'},{status:401});
   assert.equal(body.email,user.email);
   if(route.endsWith('/register'))assert.equal(body.name,user.name);
   return Response.json({token:'isolated-test-token',user},{status:route.endsWith('/register')?201:200});
  }
  if(route==='/api/account/profile'){
   assert.equal(options.headers.get('authorization'),'Bearer isolated-test-token');
   return Response.json({data:user});
  }
  if(route==='/api/rewards/admob/progress')return Response.json({data:{}});
  return Response.json({message:'Isolated test fixture'},{status:503});
 }}));
 const win=new BrowserWindow({show:false,width:1440,height:960,webPreferences:{session:isolated,sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
 const run=code=>win.webContents.executeJavaScript(code);
 const wait=async code=>{for(let i=0;i<80;i++){if(await run(code))return;await new Promise(resolve=>setTimeout(resolve,75));}throw Error('Account UI did not settle: '+code);};
 const submit=async password=>run(`(()=>{document.querySelector('input[name=email]').value='desktop-test@example.invalid';document.querySelector('input[name=password]').value=${JSON.stringify(password)};const name=document.querySelector('input[name=name]');if(name)name.value='Desktop Test';document.querySelector('.auth-form').requestSubmit();})()`);
 await win.loadURL('deen://app/profile');
 await wait(`!!document.querySelector('.auth-form')`);
 await submit('WrongPass123!');
 await wait(`document.querySelector('.auth-form .error')?.textContent==='Incorrect email or password.'`);
 await submit('FixturePass123!');
 await wait(`!!document.querySelector('.profile-web-hero')`);
 assert.equal(await run(`localStorage.getItem('deen_islam_auth_token_v2')`),'isolated-test-token');
 await win.webContents.reload();
 await wait(`!!document.querySelector('.profile-web-hero')`);
 await run(`localStorage.removeItem('deen_islam_auth_token_v2');localStorage.removeItem('deenislam_web_user')`);
 await win.webContents.reload();
 await wait(`!!document.querySelector('.auth-form .link')`);
 await run(`document.querySelector('.auth-form .link').click()`);
 await wait(`!!document.querySelector('input[name=name]')`);
 await submit('FixturePass123!');
 await wait(`!!document.querySelector('.profile-web-hero')`);
 assert.ok(calls.some(call=>call.route==='/api/auth/register'));
 console.log('Passed: wrong-password feedback, login, saved session reload, signup and authenticated profile through desktop API proxy.');
 clearTimeout(timeout);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(timeout);app.exit(1);});
