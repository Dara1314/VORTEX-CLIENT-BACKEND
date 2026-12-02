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
    // Navigate specifically to the 'title-screen' tab
    await mainWindow.webContents.executeJavaScript(`
      const buttons = Array.from(document.querySelectorAll('button'));
      const titleScreenBtn = buttons.find(b => b.textContent.includes('Title Screen (2.0)'));
      if (titleScreenBtn) {
        titleScreenBtn.click();
      }
    `);

    setTimeout(async () => {
      const nativeImage = await mainWindow.webContents.capturePage();
      const buffer = nativeImage.toPNG();
      const outBrain = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\vortex_cockpit_menu_live.png';
      fs.writeFileSync(outBrain, buffer);
      console.log('[COCKPIT TITLE SCREEN CAPTURED SUCCESSFULLY]', buffer.length, outBrain);

      setTimeout(() => {
        app.quit();
        process.exit(0);
      }, 500);
    }, 2000);
  }, 1500);
});
