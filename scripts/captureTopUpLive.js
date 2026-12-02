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
  process.env.PAYMENT_MODE = 'test'; // Render offline KHQR sample for UI verification screenshot
  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const paymentService = new CutLuyPaymentService(db, logger);
  const backendContext = {
    db,
    logger,
    authService: new AuthService(db, logger),
    capeService: new CapeService(db, logger),
    storeService: new StoreService(db, logger),
    paymentService,
  };

  mainWindow = new BrowserWindow({
    width: 1280,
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
    // Open Top-Up Modal directly via TOP UP button on Title Screen
    await mainWindow.webContents.executeJavaScript(`(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const topUpBtn = buttons.find(b => b.textContent.trim().includes('TOP UP'));
      if (topUpBtn) topUpBtn.click();
    })()`);

    setTimeout(async () => {
      // Click CONTINUE -> CONTINUE TO PAYMENT -> GENERATE LIVE KHQR
      await mainWindow.webContents.executeJavaScript(`(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const c = btns.find(b => b.textContent.includes('CONTINUE'));
        if (c) c.click();
      })()`);

      setTimeout(async () => {
        await mainWindow.webContents.executeJavaScript(`(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const g = btns.find(b => b.textContent.includes('GENERATE LIVE KHQR'));
          if (g) g.click();
        })()`);

        setTimeout(async () => {
          const img = await mainWindow.webContents.capturePage();
          const outPath = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\cutluy_khqr_card_live.png';
          fs.writeFileSync(outPath, img.toPNG());
          console.log('[CAPTURED CUTLUY KHQR CARD]', outPath);

          setTimeout(() => {
            app.quit();
            process.exit(0);
          }, 400);
        }, 1800);
      }, 600);
    }, 800);
  }, 1500);
});
