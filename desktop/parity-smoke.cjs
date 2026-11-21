// Exercise the actual bundled web screens inside sandboxed Electron, without
// publishing content, sending messages, or changing any real account.
const {app,BrowserWindow,protocol,session}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createAppHandler,DEFAULT_API}=require('./local-app.cjs');
const output=path.join(__dirname,'.runtime','parity');
app.setPath('userData',path.join(output,'profile'));
protocol.registerSchemesAsPrivileged([{scheme:'deen',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const deadline=setTimeout(()=>{console.error('Page parity test timed out');app.exit(1);},120000);
app.whenReady().then(async()=>{
 await fs.mkdir(output,{recursive:true});
 const isolated=session.fromPartition('desktop-parity-test');
 isolated.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,cb)=>cb({cancel:true}));
 isolated.setPermissionRequestHandler((_c,_p,cb)=>cb(false));
 isolated.protocol.handle('deen',createAppHandler({root:path.join(__dirname,'renderer-dist'),apiBase:DEFAULT_API,fetchApi:async url=>{
  if(new URL(url).pathname==='/api/masala')return Response.json({data:[{id:'default-0',title:'Prayer',categoryKey:'Prayer',language:'en',published:true,topics:[{id:'preview',title:'Reader test',parts:[{id:'part-one',title:'Desktop reader preview',pages:[{markdown:'<p>Reader first page preview.</p>'},{markdown:'<p>Reader second page preview.</p>'}]}]}]}]});
  if(new URL(url).pathname==='/api/notifications/parity-notice')return Response.json({data:{title:'Notification preview',body:'Shared web article rendered in the desktop app.',category:'general',createdAt:'2026-11-17T00:00:00Z'}});
  return Response.json({message:'Offline test: live API is unavailable.'},{status:503});
 }}));
 const win=new BrowserWindow({show:false,width:1440,height:960,webPreferences:{session:isolated,sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
 const evaluate=script=>win.webContents.executeJavaScript(script);
 const waitFor=async script=>{for(let i=0;i<80;i++){if(await evaluate(script))return;await new Promise(r=>setTimeout(r,75));}throw Error('UI did not settle: '+script);};
 const routes=['/','/quran','/quran/1','/hadith','/tafsir','/islamic-books','/masala','/masala/category/default-0','/prayer-times','/qibla-direction','/nearby-mosques','/islamic-ai','/daily-prayer','/ramadan','/islamic-calendar','/knowledge','/about-us','/features','/scholars','/community','/blogs','/help-center','/contact','/privacy-policy','/terms-and-conditions','/downloads','/bookmarks','/settings','/profile','/notifications','/billing-history','/tasbih','/zakat','/islamic-lifestyle','/prophets','/sahaba','/islamic-history','/duas-and-amol'];
 const results=[];
 for(const route of routes){
  await win.loadURL('deen://app'+route);
  await waitFor(`Boolean(document.querySelector('main.app')) && !document.querySelector('.desktop-error')`);
  await new Promise(r=>setTimeout(r,180));
  const state=await evaluate(`({route:location.pathname,active:document.querySelector('.sidebar nav button.active')?.textContent?.trim(),feature:!!document.querySelector('.feature-page'),home:!!document.querySelector('.quick-access'),crashed:!!document.querySelector('.desktop-error'),node:typeof window.require!=='undefined',text:document.body.innerText.length})`);
  assert.equal(state.crashed,false,route+' crashed');assert.equal(state.node,false);assert.ok(state.text>100,route+' blank');
  if(route!=='/')assert.equal(state.home,false,route+' unexpectedly rendered Home');
  results.push(state);console.log('[page]',route,state.active||'content');
  if(['/','/masala','/profile','/settings','/qibla-direction','/islamic-ai'].includes(route)){
   await evaluate('document.fonts.ready.then(()=>true)');
   await new Promise(r=>setTimeout(r,900));
   await fs.writeFile(path.join(output,(route.slice(1)||'home')+'.png'),(await win.webContents.capturePage()).toPNG());
  }
 }
 // Exercise the current shared AI layout and dialogs with isolated history.
 await win.loadURL('deen://app/islamic-ai');
 await waitFor(`!!document.querySelector('.ai-history-sidebar') && !!document.querySelector('textarea')`);
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.ai-history-sidebar')).width`),'288px');
 assert.ok(await evaluate(`document.body.innerText.includes('Deen Islam AI') && document.body.innerText.includes('1.0') && document.body.innerText.includes('0 Credits')`));
 await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Rules and virtues of Tahajjud')).click()`);
 await waitFor(`!!document.querySelector('#ai-credit-title')`);
 assert.equal(await evaluate(`document.querySelector('#ai-credit-title').textContent`),'No credits available');
 await fs.writeFile(path.join(output,'islamic-ai-credit.png'),(await win.webContents.capturePage()).toPNG());
 await evaluate(`document.querySelector('[aria-labelledby="ai-credit-title"] button').click()`);
 await evaluate(`document.querySelector('button[title="Close sidebar"]').click()`);
 await waitFor(`!document.querySelector('.ai-history-sidebar')`);
 await evaluate(`localStorage.setItem('deen_ai_saved_sessions_v2',JSON.stringify([{id:'parity-chat',title:'Desktop preview conversation',date:'2026-11-20',msgs:[]}]))`);
 await win.webContents.reload();
 await waitFor(`!!document.querySelector('.ai-history-sidebar button[title="Delete"]')`);
 await evaluate(`document.querySelector('.ai-history-sidebar button[title="Delete"]').click()`);
 await waitFor(`!!document.querySelector('#ai-delete-title')`);
 assert.equal(await evaluate(`JSON.parse(localStorage.getItem('deen_ai_saved_sessions_v2')).length`),1);
 await evaluate(`[...document.querySelectorAll('[aria-labelledby="ai-delete-title"] button')].find(b=>b.textContent==='Cancel').click()`);
 assert.equal(await evaluate(`JSON.parse(localStorage.getItem('deen_ai_saved_sessions_v2')).length`),1);
 await evaluate(`document.querySelector('.ai-history-sidebar button[title="Delete"]').click()`);
 await waitFor(`!!document.querySelector('#ai-delete-title')`);
 await evaluate(`[...document.querySelectorAll('[aria-labelledby="ai-delete-title"] button')].find(b=>b.textContent==='Delete chat').click()`);
 await waitFor(`!document.querySelector('#ai-delete-title') && !document.querySelector('.ai-history-sidebar button[title="Delete"]')`);
 assert.equal(await evaluate(`JSON.parse(localStorage.getItem('deen_ai_saved_sessions_v2')).length`),0);
 await new Promise(r=>setTimeout(r,1600));
 await fs.writeFile(path.join(output,'islamic-ai.png'),(await win.webContents.capturePage()).toPNG());
 console.log('[ai] Shared layout, sidebar toggle, zero-credit guard and confirmed deletion passed.');
 await win.loadURL('deen://app/masala');
 await waitFor(`!!document.querySelector('.masala-topics-grid a')`);
 await evaluate(`document.querySelector('.masala-topics-grid a').click()`);
 await waitFor(`location.pathname==='/masala/category/default-0' && !!document.querySelector('.masala-qa-list button')`);
 await evaluate(`document.querySelector('.masala-qa-list button').click()`);
 await waitFor(`document.body.innerText.includes('Reader first page preview.')`);
 await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Next page')).click()`);
 await waitFor(`document.body.innerText.includes('Reader second page preview.')`);
 await win.webContents.reload();
 await waitFor(`document.body.innerText.includes('Reader second page preview.')`);
 await win.loadURL('deen://app/notification/parity-notice');
 await waitFor(`document.querySelector('.noticePage h1')?.textContent==='Notification preview'`);
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.noticePage h1')).fontSize`),'38px');
 await evaluate(`document.querySelector('.noticePage a').click()`);
 await waitFor(`location.pathname==='/' && !!document.querySelector('main.app')`);
 await win.loadURL('deen://app/tasbih');await waitFor(`!!document.querySelector('.tasbih-counter strong')`);
 const before=await evaluate(`Number(document.querySelector('.tasbih-counter strong').textContent)`);
 await evaluate(`document.querySelector('.tasbih-counter').click()`);
 await waitFor(`Number(document.querySelector('.tasbih-counter strong').textContent)===${before+1}`);
 await win.webContents.reload();await waitFor(`Number(document.querySelector('.tasbih-counter strong')?.textContent)===${before+1}`);
 await fs.writeFile(path.join(output,'result.json'),JSON.stringify({pages:results,masalaCategoryAndPagination:true,notificationArticle:true,tasbihPersistence:true,onlineServices:'Not exercised: network blocked; article and Masala responses are isolated test fixtures'},null,2));
 console.log('Passed',results.length,'shared pages, notification detail, back link and saved Tasbih count.');clearTimeout(deadline);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(deadline);app.exit(1);});
