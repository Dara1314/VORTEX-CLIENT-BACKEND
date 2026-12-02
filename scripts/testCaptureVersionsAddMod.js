const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
const { registerAllIpcHandlers } = require('../dist-electron/ipcHandlers');

let mainWindow = null;
const engine = new VortexMinecraftEngine();
const artifactDir = 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3';

app.whenReady().then(async () => {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    frame: false,
    backgroundColor: '#0B0B10',
    webPreferences: {
      preload: path.join(__dirname, '..', 'dist-electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    }
  });

  registerAllIpcHandlers(mainWindow, engine);
  await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await sleep(1500);

  // 1. Switch to Versions Tab
  console.log('[Capture] Switching to Versions Tab...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const vBtn = buttons.find(b => b.textContent.includes('Versions'));
      if (vBtn) vBtn.click();
    })();
  `);
  await sleep(2000);
  let img = await mainWindow.webContents.capturePage();
  let buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'versions_page_live.png'), buf);
  console.log('[Capture] Saved versions_page_live.png:', buf.length);

  // 2. Click "Add Mods" button on the first profile card
  console.log('[Capture] Clicking "Add Mods" on profile card...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const addModBtn = buttons.find(b => b.textContent.includes('Add Mods'));
      if (addModBtn) addModBtn.click();
    })();
  `);
  await sleep(3500);
  img = await mainWindow.webContents.capturePage();
  buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'version_add_mods_modal_live.png'), buf);
  console.log('[Capture] Saved version_add_mods_modal_live.png:', buf.length);

  console.log('[All Captures Complete]');
  app.quit();
});
