const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
const { registerAllIpcHandlers } = require('../dist-electron/ipcHandlers');
const { DatabaseService } = require('../dist-electron/database/db');
const { LogService } = require('../dist-electron/services/logService');
const { AuthService } = require('../dist-electron/services/authService');
const { CapeService } = require('../dist-electron/services/capeService');
const { StoreService } = require('../dist-electron/services/storeService');
const { CutLuyPaymentService } = require('../dist-electron/services/cutluyPaymentService');

let mainWindow = null;
const engine = new VortexMinecraftEngine();

app.whenReady().then(async () => {
  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const backendContext = {
    db,
    logger,
    authService: new AuthService(db, logger),
    capeService: new CapeService(db, logger),
    storeService: new StoreService(db, logger),
    paymentService: new CutLuyPaymentService(db, logger),
  };

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 820,
    show: false,
    frame: false,
    backgroundColor: '#0B0A0E',
    webPreferences: {
      preload: path.join(__dirname, '..', 'dist-electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  registerAllIpcHandlers(mainWindow, engine, backendContext);
  await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  setTimeout(async () => {
    await mainWindow.webContents.executeJavaScript(`(() => {
      const sideButtons = Array.from(document.querySelectorAll('aside button'));
      const modBtn = sideButtons.find(b => b.textContent.trim() === 'Mod Manager');
      if (modBtn) modBtn.click();
    })()`);

    setTimeout(async () => {
      await mainWindow.webContents.executeJavaScript(`(() => {
        const buttons = Array.from(document.querySelectorAll('button')).filter(b => !b.closest('aside'));
        const f1Btn = buttons.find(b => b.textContent.includes('VORTEX F1 Mod'));
        if (f1Btn) f1Btn.click();
      })()`);

      setTimeout(async () => {
        const img = await mainWindow.webContents.capturePage();
        const out = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\vortex_f1_manager_live.png';
        fs.writeFileSync(out, img.toPNG());
        console.log('[CAPTURED VORTEX F1 MANAGER]', out);
        setTimeout(() => app.quit(), 300);
      }, 1600);
    }, 1800);
  }, 1500);
});
