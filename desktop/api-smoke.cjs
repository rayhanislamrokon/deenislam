const {app,BrowserWindow,protocol,session,net}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createAppHandler,getApiBase}=require('./local-app.cjs');
protocol.registerSchemesAsPrivileged([{scheme:'deen',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const production=process.argv.includes('--production-api');
const output=path.join(__dirname,'.runtime',production?'production-api-smoke':'api-smoke');
app.setPath('userData',path.join(output,'profile'));
const deadline=setTimeout(()=>{console.error('Live Quran test timed out');app.exit(1);},45000);
app.whenReady().then(async()=>{
 await fs.mkdir(output,{recursive:true});
 const isolated=session.fromPartition('live-api-smoke');
 const requests=[];
 isolated.setPermissionRequestHandler((_c,_p,cb)=>cb(false));
 isolated.protocol.handle('deen',createAppHandler({root:path.join(__dirname,'renderer-dist'),apiBase:production?getApiBase(true):getApiBase(false,process.env.DEEN_DESKTOP_API_URL),fetchApi:async(url,options)=>{
  const response=await net.fetch(url,options);
  console.log('[api]',new URL(url).pathname,response.status);
  if(url.includes('/api/quran/surahs'))requests.push({url,status:response.status});
  return response;
 }}));
 const win=new BrowserWindow({show:false,width:1440,height:960,webPreferences:{session:isolated,sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
 await win.loadURL('deen://app/quran');
 const evaluate=script=>win.webContents.executeJavaScript(script);
 let selectedSurahTab=false;
 for(let i=0;i<300;i++){
  if(!selectedSurahTab && await evaluate(`!!document.querySelector('.quran-browse-tabs button:nth-child(2)')`)){
   await evaluate(`document.querySelector('.quran-browse-tabs button:nth-child(2)').click()`);selectedSurahTab=true;
  }
  if(requests.some(r=>r.status===200) && await evaluate(`document.querySelectorAll('.web-surah-card').length===114`))break;
  await new Promise(r=>setTimeout(r,100));
 }
 const text=await evaluate('document.body.innerText');
 assert.equal(await evaluate(`document.querySelectorAll('.web-surah-card').length`),114,'Real Quran surah list did not appear');
 assert.ok(requests.some(r=>r.status===200),'Quran API did not return 200');
 assert.ok(!text.includes('Unable to load data'));
 await new Promise(r=>setTimeout(r,1500));
 await evaluate('document.fonts.ready.then(()=>true)');
 await fs.writeFile(path.join(output,'quran.png'),(await win.webContents.capturePage()).toPNG());
 console.log('Live Quran data loaded inside sandboxed desktop:',JSON.stringify(requests));
 if(production){
  for(const mode of ['login','register']){
   const result=await evaluate(`fetch('/api/auth/${mode}',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(async r=>({status:r.status,body:await r.json()}))`);
   console.log('[auth-validation]',mode,JSON.stringify(result));
   assert.equal(result.status,mode==='login'?401:400,mode+' should return server validation, not a proxy connection error');
  }
 }
 clearTimeout(deadline);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(deadline);app.exit(1);});
