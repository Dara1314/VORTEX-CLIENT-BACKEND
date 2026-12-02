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

  mainWindow.webContents.on('console-message', (_, level, msg) => {
    console.log('[Renderer Console]:', msg);
  });

  registerAllIpcHandlers(mainWindow, engine);
  await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await sleep(1500);

  // 1. Capture Resource Packs Page
  console.log('[Capture] Switching to Resource Packs...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const rpBtn = buttons.find(b => b.textContent.includes('Resource Packs'));
      if (rpBtn) rpBtn.click();
    })();
  `);
  await sleep(3500);
  let img = await mainWindow.webContents.capturePage();
  let buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'modrinth_resourcepacks_live.png'), buf);
  console.log('[Capture] Saved modrinth_resourcepacks_live.png:', buf.length);

  // 2. Capture Shaders Page
  console.log('[Capture] Switching to Shaders...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const shBtn = buttons.find(b => b.textContent.includes('Shaders'));
      if (shBtn) shBtn.click();
    })();
  `);
  await sleep(3500);
  img = await mainWindow.webContents.capturePage();
  buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'modrinth_shaders_live.png'), buf);
  console.log('[Capture] Saved modrinth_shaders_live.png:', buf.length);

  // 3. Capture Servers Page with Modrinth Discover tab
  console.log('[Capture] Switching to Servers Discover...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const srvBtn = buttons.find(b => b.textContent.includes('Servers') && !b.textContent.includes('Saved'));
      if (srvBtn) srvBtn.click();
    })();
  `);
  await sleep(1000);
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const subBtns = Array.from(document.querySelectorAll('button'));
      const discBtn = subBtns.find(b => b.textContent.includes('Discover Online'));
      if (discBtn) discBtn.click();
    })();
  `);
  await sleep(4000);
  img = await mainWindow.webContents.capturePage();
  buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'modrinth_servers_live.png'), buf);
  console.log('[Capture] Saved modrinth_servers_live.png:', buf.length);

  // 4. Capture Modpacks Page
  console.log('[Capture] Switching to Modpacks...');
  await mainWindow.webContents.executeJavaScript(`
    (() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const mpBtn = buttons.find(b => b.textContent.includes('Modpacks'));
      if (mpBtn) mpBtn.click();
    })();
  `);
  await sleep(3500);
  img = await mainWindow.webContents.capturePage();
  buf = img.toPNG();
  fs.writeFileSync(path.join(artifactDir, 'modrinth_modpacks_live.png'), buf);
  console.log('[Capture] Saved modrinth_modpacks_live.png:', buf.length);
  console.log('[Capture] Saved modrinth_servers_live.png:', buf.length);

  console.log('[All Captures Complete]');
  app.quit();
});
