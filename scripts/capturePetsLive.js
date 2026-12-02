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
  const storeService = new StoreService(db, logger);
  const backendContext = {
    db,
    logger,
    authService: new AuthService(db, logger),
    capeService: new CapeService(db, logger),
    storeService,
    paymentService: new CutLuyPaymentService(db, logger),
  };

  // Seed temporary ownership of Fox & Red Panda for usr_admin_001 if not already owned so My Pets UI is showcased
  const userId = 'usr_admin_001';
  const tempPets = ['prod_pet_fox', 'prod_pet_red_panda', 'prod_pet_penguin'];
  const hadPets = {};
  for (const pid of tempPets) {
    hadPets[pid] = !!db.queryOne('SELECT 1 FROM user_products WHERE user_id = ? AND product_id = ?', [userId, pid]);
    if (!hadPets[pid]) {
      const pidRec = `pur_cap_${Date.now()}_${pid}`;
      db.run(
        'INSERT OR IGNORE INTO user_products (user_id, product_id, purchase_id, acquired_at, is_equipped) VALUES (?, ?, ?, ?, ?)',
        [userId, pid, pidRec, new Date().toISOString(), pid === 'prod_pet_fox' ? 1 : 0]
      );
    }
  }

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
    // 1. Open Store via sidebar -> Pets tab
    await mainWindow.webContents.executeJavaScript(`(() => {
      const sideButtons = Array.from(document.querySelectorAll('aside button'));
      const storeBtn = sideButtons.find(b => b.textContent.trim() === 'Store');
      if (storeBtn) storeBtn.click();
    })()`);

    setTimeout(async () => {
      await mainWindow.webContents.executeJavaScript(`(() => {
        const buttons = Array.from(document.querySelectorAll('button')).filter(b => !b.closest('aside'));
        const petsBtn = buttons.find(b => b.textContent.trim() === 'Pets');
        if (petsBtn) petsBtn.click();
      })()`);

      setTimeout(async () => {
        const img1 = await mainWindow.webContents.capturePage();
        const out1 = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\pets_store_live.png';
        fs.writeFileSync(out1, img1.toPNG());
        console.log('[CAPTURED STORE PETS]', out1);

        // 2. Open Cosmetics via sidebar -> My Pets tab
        await mainWindow.webContents.executeJavaScript(`(() => {
          const sideButtons = Array.from(document.querySelectorAll('aside button'));
          const cosBtn = sideButtons.find(b => b.textContent.trim().includes('Cosmetics'));
          if (cosBtn) cosBtn.click();
        })()`);

        setTimeout(async () => {
          await mainWindow.webContents.executeJavaScript(`(() => {
            const buttons = Array.from(document.querySelectorAll('button')).filter(b => !b.closest('aside'));
            const myPetsBtn = buttons.find(b => b.textContent.includes('My Pets'));
            if (myPetsBtn) myPetsBtn.click();
          })()`);

          setTimeout(async () => {
            const img2 = await mainWindow.webContents.capturePage();
            const out2 = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\pets_cosmetics_live.png';
            fs.writeFileSync(out2, img2.toPNG());
            console.log('[CAPTURED COSMETICS MY PETS]', out2);

            // Clean up temporary seeded ownership
            for (const pid of tempPets) {
              if (!hadPets[pid]) {
                db.run('DELETE FROM user_products WHERE user_id = ? AND product_id = ?', [userId, pid]);
              }
            }

            setTimeout(() => {
              app.quit();
            }, 300);
          }, 1500);
        }, 2200);
      }, 1400);
    }, 1000);
  }, 1800);
});
