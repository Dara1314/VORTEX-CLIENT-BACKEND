const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    frame: false,
    show: false,
    backgroundColor: '#0B0B10',
    webPreferences: {
      preload: path.join(__dirname, '..', 'dist-electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    }
  });

  const { registerAllIpcHandlers } = require('../dist-electron/ipcHandlers');
  const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
  const engine = new VortexMinecraftEngine();
  registerAllIpcHandlers(win, engine);

  win.webContents.on('console-message', (e, level, msg, line, src) => {
    console.log('[RENDERER CONSOLE]', level, msg, src + ':' + line);
  });

  win.webContents.on('did-fail-load', (e, code, desc, url) => {
    console.error('[DID FAIL LOAD]', code, desc, url);
  });

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  console.log('Loading file:', indexPath);
  await win.loadFile(indexPath);

  setTimeout(async () => {
    const img = await win.webContents.capturePage();
    const outPath = path.join(__dirname, '..', 'real_render_capture.png');
    fs.writeFileSync(outPath, img.toPNG());
    console.log('[SCREENSHOT SAVED] Size:', img.toPNG().length);
    app.quit();
  }, 2500);
});
