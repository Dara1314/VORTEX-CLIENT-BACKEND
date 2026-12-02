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
    width: 1280,
    height: 800,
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
    // Open AccountModal by clicking account profile pill in TitleBar
    await mainWindow.webContents.executeJavaScript(`(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const accBtn = buttons.find(b => b.textContent.includes('Dara') || b.textContent.includes('Account'));
      if (accBtn) accBtn.click();
    })()`);

    setTimeout(async () => {
      // Trigger SIGN IN WITH MICROSOFT button
      mainWindow.webContents.executeJavaScript(`(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const msBtn = buttons.find(b => b.textContent.includes('SIGN IN WITH MICROSOFT'));
        if (msBtn) msBtn.click();
      })()`).catch(() => {});

      // Inspect the child BrowserWindow that opened for login.live.com
      setTimeout(async () => {
        const allWins = BrowserWindow.getAllWindows();
        const msWin = allWins.find((w) => w.id !== mainWindow.id);
        if (!msWin) {
          console.error('[FAIL] Microsoft Sign-In BrowserWindow did not open!');
          app.exit(1);
          return;
        }
        const loadedUrl = msWin.webContents.getURL();
        const pageTitle = await msWin.webContents.executeJavaScript('document.title').catch(() => '');
        const bodyText = await msWin.webContents.executeJavaScript('document.body?.innerText?.slice(0, 300) || ""').catch(() => '');
        console.log('[MS AUTH POPUP URL]', loadedUrl);
        console.log('[MS AUTH POPUP TITLE]', pageTitle);
        if (loadedUrl.includes('AADSTS700016') || bodyText.includes('AADSTS700016')) {
          console.error('[FAIL] AADSTS700016 appeared in Microsoft Auth window!');
          app.exit(1);
          return;
        }
        const img = await msWin.webContents.capturePage();
        const out = 'C:\\Users\\rosv2\\.gemini\\antigravity\\brain\\cf48eba6-35fa-46d0-9612-7ee148936bb3\\ms_auth_popup_live.png';
        fs.writeFileSync(out, img.toPNG());
        console.log('[CAPTURED MS AUTH POPUP]', out);
        msWin.close();
        setTimeout(() => app.quit(), 400);
      }, 3200);
    }, 800);
  }, 1500);
});
