const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
const { registerAllIpcHandlers } = require('../dist-electron/ipcHandlers');

let mainWindow = null;
const engine = new VortexMinecraftEngine();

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
  
  setTimeout(async () => {
    // Click Mod Manager button in Sidebar
    await mainWindow.webContents.executeJavaScript(`
      const buttons = Array.from(document.querySelectorAll('button'));
      const modBtn = buttons.find(b => b.textContent.includes('Mod Manager'));
      if (modBtn) modBtn.click();
    `);

    // Wait 3.5s for Modrinth API search to populate cards
    setTimeout(async () => {
      const nativeImage = await mainWindow.webContents.capturePage();
      const buffer = nativeImage.toPNG();
      const out = path.join(__dirname, '..', 'mod_manager_modrinth.png');
      fs.writeFileSync(out, buffer);
      console.log('[MOD MANAGER MODRINTH CAPTURED]', buffer.length);
      app.quit();
    }, 3500);
  }, 1500);
});
