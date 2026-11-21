// Real Chromium smoke test of the bundled UI with every network request blocked.
const { app, BrowserWindow, protocol, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const assert = require('node:assert/strict');
const { createAppHandler, DEFAULT_API } = require('./local-app.cjs');

const output = path.join(__dirname, '.runtime', 'smoke');
fsSync.mkdirSync(output, { recursive: true });
app.setPath('userData', path.join(output, 'profile'));
protocol.registerSchemesAsPrivileged([{
  scheme: 'deen', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);
const timeout = setTimeout(() => { console.error('Desktop smoke test timed out'); app.exit(1); }, 45000);
app.whenReady().then(async () => {
  const isolated = session.fromPartition('desktop-offline-test');
  isolated.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  isolated.setPermissionCheckHandler(() => false);
  isolated.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, callback) => callback({ cancel: true }));
  isolated.protocol.handle('deen', createAppHandler({
    root: path.join(__dirname, 'renderer-dist'), apiBase: DEFAULT_API,
    fetchApi: async () => { throw new Error('Offline test'); },
  }));
  const win = new BrowserWindow({ width: 1440, height: 960, show: false,
    webPreferences: { session: isolated, sandbox: true, nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
  });
  win.webContents.on('console-message', event => {
    if (event.level === 'error') console.error('[renderer]', event.message);
  });
  const evaluate = async script => {
    try { return await win.webContents.executeJavaScript(script); }
    catch (error) {
      await fs.writeFile(path.join(output, 'failure.png'), (await win.webContents.capturePage()).toPNG());
      throw new Error('Renderer script failed: ' + script + '\n' + error);
    }
  };
  const waitFor = async script => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(script)) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('UI condition failed: ' + script);
  };
  const screenshot = async name => {
    await evaluate('document.fonts.ready.then(() => true)');
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    // Let the shared UI's entrance transitions finish before visual inspection.
    await new Promise(resolve => setTimeout(resolve, 600));
    await fs.writeFile(path.join(output, name + '.png'), (await win.webContents.capturePage()).toPNG());
  };
  await win.loadURL('deen://app/');
  console.log('[smoke] Local HTML loaded');
  await waitFor('document.querySelectorAll(".sidebar nav button").length > 10');
  await waitFor(`!document.body.innerText.includes('Loading date...')`);
  const home = await evaluate(`({
    url: location.href,
    sidebarItems: document.querySelectorAll('.sidebar nav button').length,
    imageCount: document.images.length,
    loadedImages: [...document.images].filter(x => x.complete && x.naturalWidth > 0).length,
    appCount: document.querySelectorAll('main.app').length,
    nodeExposed: typeof window.require !== 'undefined' || typeof window.process !== 'undefined',
    remoteScripts: [...document.scripts].filter(x => /^https?:/.test(x.src)).length,
    sidebarWidth: document.querySelector('.sidebar').getBoundingClientRect().width
  })`);
  assert.equal(home.appCount, 1);
  assert.equal(home.nodeExposed, false);
  assert.equal(home.remoteScripts, 0);
  assert.ok(home.sidebarWidth > 100, 'Shared CSS must be applied');
  await screenshot('home');
  for (const width of [320,375,420,479,551,680,811,1440]) {
    win.setContentSize(width, 960);
    await new Promise(resolve => setTimeout(resolve, 120));
    const header = await evaluate(`(() => {
      const bar=document.querySelector('.topbar');
      const bounds=bar.getBoundingClientRect();
      const controls=[...bar.children].filter(el=>getComputedStyle(el).display!=='none').map(el=>{
        const r=el.getBoundingClientRect();return {name:el.className,left:r.left,right:r.right,top:r.top,bottom:r.bottom};
      });
      return {right:bounds.right,controls,greeting:getComputedStyle(bar.querySelector('.profile>span')).display};
    })()`);
    if(width<=680){
      assert.equal(header.greeting,'none','Mobile profile greeting must be collapsed');
      const controls=header.controls.sort((a,b)=>a.left-b.left);
      for(let i=0;i<controls.length;i++){
        assert.ok(controls[i].right<=header.right+1,'Header control overflows at '+width+': '+controls[i].name);
        if(i)assert.ok(controls[i-1].right<=controls[i].left+1,'Header controls overlap at '+width+': '+JSON.stringify(controls));
      }
    }else assert.notEqual(header.greeting,'none','Desktop profile greeting remains visible');
    if(width===479)await screenshot('mobile-header-479');
  }
  console.log('[smoke] Header controls fit at 320, 375, 420, 479, 551, 680, 811 and 1440px.');
  for (const width of [375,551,811,1017,1221,1621]) {
    win.setContentSize(width, 1000);
    await evaluate(`document.querySelector('.sidebar').style.display='none';document.querySelector('.workspace').style.cssText='width:100%;margin:0;padding:0;min-width:0';document.querySelector('#deen-site-footer').scrollIntoView()`);
    await new Promise(resolve => setTimeout(resolve, 200));
    const footer = await evaluate(`(() => {
      const root=document.querySelector('#deen-site-footer'), image=root.querySelector('.site-footer-original'),content=root.querySelector('.footer-live-content');
      const rect=root.getBoundingClientRect();
      return {width:rect.width,overflow:root.scrollWidth>root.clientWidth+1,imageHeight:image.getBoundingClientRect().height,contentTop:content.getBoundingClientRect().top+parseFloat(getComputedStyle(content).paddingTop)-rect.top};
    })()`);
    assert.equal(footer.overflow,false,'Footer overflow at '+width);
    assert.ok(footer.contentTop>0,'Content has no top inset at '+width);
    await screenshot('footer-'+width);
    console.log('[footer]',width,footer);
  }
  win.setContentSize(1440,960);
  await evaluate(`[...document.querySelectorAll('.quick-access .features button')].find(x => x.querySelector('strong')?.textContent === 'Hadith').click()`);
  await waitFor(`location.pathname === '/hadith' && !document.querySelector('.quick-access')`);
  await screenshot('hadith');
  await win.loadURL('deen://app/tasbih');
  await waitFor(`Boolean(document.querySelector('.tasbih-app'))`);
  const beforeCount = await evaluate(`Number(document.querySelector('.tasbih-counter strong').textContent)`);
  await evaluate(`document.querySelector('.tasbih-counter').click()`);
  await waitFor(`Number(document.querySelector('.tasbih-counter strong').textContent) === ${beforeCount + 1}`);
  const deepRoute = await evaluate('location.href');
  await screenshot('tasbih');
  await win.loadURL('deen://app/tasbih');
  await waitFor(`Boolean(document.querySelector('.tasbih-app'))`);
  await waitFor(`Number(document.querySelector('.tasbih-counter strong').textContent) === ${beforeCount + 1}`);
  const result = { home, deepRoute, offlineNavigation: true, deepReload: true, tasbihPersistence: true, screenshots: output };
  await fs.writeFile(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  clearTimeout(timeout);
  app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
