// Windows desktop wrapper (Electron) for this web app.
// The app's files are served from app://local/ so storage, modules and
// fetch behave like the website. Built by .github/workflows/android-apk.yml.
const { app, BrowserWindow, protocol, net, shell, session, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const cfg = require('./app.json');

const ORIGIN = 'app://local';
const WWW = app.isPackaged ? path.join(process.resourcesPath, 'www') : path.join(__dirname, 'www');

protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, allowServiceWorkers: true, codeCache: true }
}]);

if (!app.requestSingleInstanceLock()) app.quit();
app.setAppUserModelId(cfg.appId);

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 360, minHeight: 480,
    backgroundColor: cfg.background || '#000000',
    title: cfg.name,
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.on('page-title-updated', e => e.preventDefault());

  // Keyboard: F11 fullscreen, F5 reload, Ctrl+Shift+I developer tools.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === 'F5') { win.webContents.reload(); e.preventDefault(); }
    else if (input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });

  // Links to other websites open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });

  win.loadURL(ORIGIN + '/index.html');
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  protocol.handle('app', async req => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.normalize(path.join(WWW, p));
    if (!file.startsWith(WWW)) return new Response('Not found', { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    if (!cfg.isolate || !/\.html?$/i.test(file)) return res;
    // Cross-origin isolation, so the app can use every processor core.
    const h = new Headers(res.headers);
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    h.set('Cross-Origin-Embedder-Policy', 'credentialless');
    return new Response(res.body, { status: res.status, headers: h });
  });

  // Some of the app's online services only answer the website's own address,
  // so present requests as coming from the website and accept the reply.
  const ses = session.defaultSession;
  ses.webRequest.onBeforeSendHeaders({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
    const h = d.requestHeaders;
    for (const k of Object.keys(h)) if (k.toLowerCase() === 'origin' && h[k] === ORIGIN) h[k] = cfg.webOrigin;
    cb({ requestHeaders: h });
  });
  ses.webRequest.onHeadersReceived({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
    const h = d.responseHeaders || {};
    for (const k of Object.keys(h)) {
      if (k.toLowerCase() === 'access-control-allow-origin' && h[k][0] === cfg.webOrigin) h[k] = [ORIGIN];
    }
    cb({ responseHeaders: h });
  });

  createWindow();
});

app.on('window-all-closed', () => app.quit());
