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
    // 1. Open Cosmetics tab
    await mainWindow.webContents.executeJavaScript(`(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find(b => b.textContent.trim().includes('Cosmetics'));
      if (btn) btn.click();
    })()`);

    setTimeout(async () => {
      // Equip Ender Portal Dragon Cape so 3D character displays it
      await mainWindow.webContents.executeJavaScript(`(() => {
        const cards = Array.from(document.querySelectorAll('span'));
        const enderCard = cards.find(s => s.textContent.trim().includes('Ender Portal Dragon Cape'));
        if (enderCard) enderCard.click();
      })()`);

      setTimeout(async () => {
        const img1 = await mainWindow.webContents.capturePage();
        const out1 = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\cape_cosmetics_live.png';
        fs.writeFileSync(out1, img1.toPNG());
        console.log('[CAPTURED COSMETICS ENDER DRAGON]', out1);

        // 2. Open Store -> Capes category -> Preview Paladin Sovereign Cross Cape
        await mainWindow.webContents.executeJavaScript(`(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const storeBtn = buttons.find(b => b.textContent.trim() === 'Store');
          if (storeBtn) storeBtn.click();
        })()`);

        setTimeout(async () => {
          await mainWindow.webContents.executeJavaScript(`(() => {
            const buttons = Array.from(document.querySelectorAll('button'));
            const capesBtn = buttons.find(b => b.textContent.trim() === 'Capes');
            if (capesBtn) capesBtn.click();
          })()`);

          setTimeout(async () => {
            await mainWindow.webContents.executeJavaScript(`(() => {
              const buttons = Array.from(document.querySelectorAll('button'));
              const paladinBtn = buttons.find(b => b.textContent.trim().includes('Paladin Sovereign'));
              if (paladinBtn) paladinBtn.click();
            })()`);

            setTimeout(async () => {
              const img2 = await mainWindow.webContents.capturePage();
              const out2 = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\cape_store_3d_live.png';
              fs.writeFileSync(out2, img2.toPNG());
              console.log('[CAPTURED STORE PALADIN CROSS]', out2);

              setTimeout(() => {
                app.quit();
                process.exit(0);
              }, 400);
            }, 1400);
          }, 900);
        }, 1200);
      }, 1400);
    }, 1500);
  }, 1500);
});
