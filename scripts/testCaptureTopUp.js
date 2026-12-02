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
    // Navigate to title-screen / home
    await mainWindow.webContents.executeJavaScript(`
      if (window.vortexAPI) {
        // Trigger TitleScreen view
        const buttons = Array.from(document.querySelectorAll('button'));
        const menuBtn = buttons.find(b => b.textContent.includes('Title Screen') || b.textContent.includes('Menu') || b.title?.includes('Menu'));
        if (menuBtn) menuBtn.click();
      }
    `);

    setTimeout(async () => {
      const nativeImage = await mainWindow.webContents.capturePage();
      const buffer = nativeImage.toPNG();
      const out = path.join(__dirname, '..', 'vortex_topup_menu_live.png');
      fs.writeFileSync(out, buffer);
      console.log('[MENU WITH TOP UP BUTTON CAPTURED]', buffer.length);

      // Now click the TOP UP button to capture the TopUpModal
      await mainWindow.webContents.executeJavaScript(`
        const buttons = Array.from(document.querySelectorAll('button'));
        const topUpBtn = buttons.find(b => b.textContent.includes('TOP UP'));
        if (topUpBtn) topUpBtn.click();
      `);

      setTimeout(async () => {
        const modalImg = await mainWindow.webContents.capturePage();
        const modalBuf = modalImg.toPNG();
        const outModal = path.join(__dirname, '..', 'vortex_topup_modal_live.png');
        fs.writeFileSync(outModal, modalBuf);
        console.log('[TOP UP MODAL CAPTURED]', modalBuf.length);

        const artDir = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3';
        fs.copyFileSync(out, path.join(artDir, 'vortex_topup_menu_live.png'));
        fs.copyFileSync(outModal, path.join(artDir, 'vortex_topup_modal_live.png'));
        console.log('[CAPTURES COPIED TO ARTIFACT DIR]');
        app.quit();
      }, 1500);
    }, 1500);
  }, 2000);
});
