const { app, BrowserWindow, Menu, dialog, shell, session, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { getStartUrl, isInternal, isExternal } = require('./navigation.cjs');
const { getApiBase, createAppHandler } = require('./local-app.cjs');
console.log('[desktop] Application loaded');
protocol.registerSchemesAsPrivileged([{
  scheme: 'deen', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);

// Keep development sessions separate from packaged builds and other Electron apps.
if (!app.isPackaged) {
  const profilePath = path.join(__dirname, '.runtime', 'profile');
  const cachePath = path.join(__dirname, '.runtime', 'cache');
  fs.mkdirSync(profilePath, { recursive: true });
  fs.mkdirSync(cachePath, { recursive: true });
  app.setPath('userData', profilePath);
  app.setPath('sessionData', cachePath);
}
const appUserModelId = process.windowsStore
  ? (() => { const identity = require('./store-identity.json'); return `${identity.packageFamilyName}!${identity.applicationId}`; })()
  : 'app.deenislam.desktop';
app.setAppUserModelId(appUserModelId);
const startUrl = getStartUrl();
const apiBase = getApiBase(app.isPackaged, process.env.DEEN_DESKTOP_API_URL);
console.log('[desktop] Content API:', apiBase);
let mainWindow;

async function openExternal(url) {
  if (!isExternal(url)) return;
  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'question', title: 'Open external link',
    message: 'Open this link in your default application?',
    detail: url, buttons: ['Cancel', 'Open link'], defaultId: 0, cancelId: 0,
  });
  if (response === 1) await shell.openExternal(url).catch(() => {});
}

function loadHome() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.loadURL(startUrl).catch(() => {});
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'Deen Islam', width: 1440, height: 960, minWidth: 900, minHeight: 640,
    backgroundColor: '#f4f7f5', icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      nodeIntegration: false, contextIsolation: true, sandbox: true,
      webSecurity: true, allowRunningInsecureContent: false,
      partition: 'persist:deen-islam',
    },
  });
  const contents = mainWindow.webContents;
  mainWindow.show();
  mainWindow.focus();
  console.log('[desktop] Window created:', startUrl);
  const guardNavigation = (event, url) => {
    if (isInternal(url, startUrl)) return;
    event.preventDefault();
    void openExternal(url);
  };
  contents.on('will-navigate', guardNavigation);
  contents.on('will-redirect', guardNavigation);
  contents.on('will-attach-webview', event => event.preventDefault());
  contents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url, startUrl)) mainWindow.loadURL(url).catch(() => {});
    else void openExternal(url);
    return { action: 'deny' };
  });
  contents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) console.error('[desktop] Page load failed:', description);
  });
  mainWindow.on('page-title-updated', event => { event.preventDefault(); });
  mainWindow.on('closed', () => { mainWindow = null; });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Deen Islam', submenu: [
      { label: 'Home', accelerator: 'Alt+Home', click: loadHome },
      { label: 'Back', accelerator: 'Alt+Left', click: () => {
        if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
      } },
      { label: 'Reload', accelerator: 'Ctrl+R', click: () => {
        contents.reload();
      } },
      { type: 'separator' }, { role: 'quit' },
    ] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
      { type: 'separator' }, { role: 'togglefullscreen' }] },
  ]));
  loadHome();
}

if (!app.requestSingleInstanceLock()) {
  console.log('[desktop] App is already running; focusing its window.');
  app.quit();
}
else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); }
  });
  app.whenReady().then(() => {
    console.log('[desktop] Electron ready');
    const desktopSession = session.fromPartition('persist:deen-islam');
    desktopSession.protocol.handle('deen', createAppHandler({
      root: path.join(__dirname, 'renderer-dist'), apiBase,
      fetchApi: (url, options) => net.fetch(url, options),
    }));
    // Request permission explicitly for the trusted website; deny other origins.
    desktopSession.setPermissionCheckHandler((contents, permission, origin) =>
      Boolean(contents && isInternal(origin, startUrl) &&
        ['geolocation', 'notifications', 'fullscreen', 'clipboard-sanitized-write'].includes(permission)));
    desktopSession.setPermissionRequestHandler(async (contents, permission, callback, details) => {
      if (!isInternal(details.requestingUrl || contents.getURL(), startUrl) ||
          !['geolocation', 'notifications', 'fullscreen', 'clipboard-sanitized-write'].includes(permission)) return callback(false);
      if (['fullscreen', 'clipboard-sanitized-write'].includes(permission)) return callback(true);
      const result = await dialog.showMessageBox(mainWindow, {
        type: 'question', title: 'Deen Islam',
        message: permission === 'geolocation'
          ? 'Allow your location for prayer times and nearby mosques?'
          : 'Allow Deen Islam to show notifications?',
        buttons: ['Don’t allow', 'Allow'], defaultId: 0, cancelId: 0,
      });
      callback(result.response === 1);
    });
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  }).catch(error => { console.error('[desktop] Startup failed:', error); app.exit(1); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
