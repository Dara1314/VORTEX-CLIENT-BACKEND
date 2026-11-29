import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { VortexMinecraftEngine } from './minecraft';
import { registerAllIpcHandlers, BackendContext } from './ipcHandlers';

let mainWindow: BrowserWindow | null = null;
const engine = new VortexMinecraftEngine();
let backendContext: BackendContext = {};
let paymentServer: any = null;

async function initBackend() {
  try {
    const { DatabaseService } = require('./database/db');
    const { LogService } = require('./services/logService');
    const { AuthService } = require('./services/authService');
    const { CapeService } = require('./services/capeService');
    const { CutLuyPaymentService } = require('./services/cutluyPaymentService');
    const { createPaymentServer } = require('./server');

    const db = new DatabaseService();
    await db.init();

    const logger = new LogService();
    logger.log('launcher', 'VORTEX CLIENT Database & Core Services initialized.');

    const authService = new AuthService(db, logger);
    const capeService = new CapeService(db, logger);
    const paymentService = new CutLuyPaymentService(db, logger);

    backendContext = {
      db,
      logger,
      authService,
      capeService,
      paymentService,
    };

    const expressApp = createPaymentServer(db, logger, paymentService, authService, capeService);
    paymentServer = expressApp.listen(4000, () => {
      console.log('[Backend] VORTEX REST API & CutLuy Payment Server listening on http://localhost:4000');
    });

    paymentServer.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn('[Backend] Port 4000 in use; payment endpoints available via running instance.');
      } else {
        console.error('[Backend] Express server error:', err);
      }
    });
  } catch (e: any) {
    console.warn('[Backend] Initialized with embedded IPC fallback handler:', e.message);
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, '../build/icon.ico');
  const preloadPath = fs.existsSync(path.join(__dirname, 'preload.js'))
    ? path.join(__dirname, 'preload.js')
    : path.join(app.getAppPath(), 'dist-electron', 'preload.js');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    frame: false, // Custom 48px draggable top bar
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#0B0B10',
    show: false,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
    },
  });

  // Register all system IPC handlers with backend context
  registerAllIpcHandlers(mainWindow, engine, backendContext);

  const distPath1 = path.join(__dirname, '../dist/index.html');
  const distPath2 = path.join(app.getAppPath(), 'dist', 'index.html');
  const localHtmlPath = fs.existsSync(distPath1) ? distPath1 : distPath2;

  const isExplicitDev = process.env.NODE_ENV === 'development' || !!process.env.VITE_DEV_SERVER_URL;
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

  // Fallback to local bundled index.html on failure to avoid black screen
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Electron] Renderer failed to load (${errorCode}): ${errorDescription} at ${validatedURL}`);
    if (validatedURL.includes('5173') && fs.existsSync(localHtmlPath)) {
      console.log(`[Electron] Falling back to local file: ${localHtmlPath}`);
      mainWindow?.loadFile(localHtmlPath);
    }
  });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    if (level >= 2) {
      console.warn(`[Renderer Warning/Error] ${message} (${sourceId}:${line})`);
    }
  });

  if (isExplicitDev && !fs.existsSync(localHtmlPath)) {
    mainWindow.loadURL(devUrl);
  } else if (fs.existsSync(localHtmlPath)) {
    mainWindow.loadFile(localHtmlPath);
  } else {
    mainWindow.loadURL(devUrl);
  }

  // Open devtools if debugging
  if (process.env.VORTEX_DEBUG === '1') {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await initBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (paymentServer) {
    try { paymentServer.close(); } catch {}
  }
  if (backendContext.db) {
    try { backendContext.db.persist(); } catch {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
