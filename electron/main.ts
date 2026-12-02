import { app, BrowserWindow, ipcMain, shell, nativeImage, session } from 'electron';
import path from 'path';
import fs from 'fs';
import { VortexMinecraftEngine } from './minecraft';
import { registerAllIpcHandlers, BackendContext } from './ipcHandlers';

// Disable redundant dev warnings in console once handled via proper CSP
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';

// Set Application User Model ID for proper Windows taskbar grouping and icon binding
app.setAppUserModelId('com.vortexclient.launcher');

// Hardware acceleration & GPU sandbox stability flags to prevent black screens
if (process.argv.includes('--disable-gpu') || process.env.VORTEX_DISABLE_GPU === '1') {
  app.disableHardwareAcceleration();
}
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-process-crash-limit');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

// Enforce single instance lock to prevent locked caches and EADDRINUSE crashes
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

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
    const { StoreService } = require('./services/storeService');
    const { CutLuyPaymentService } = require('./services/cutluyPaymentService');
    const { createPaymentServer } = require('./server');

    const db = new DatabaseService();
    await db.init();

    const logger = new LogService();
    logger.log('launcher', 'VORTEX CLIENT Database & Core Services initialized.');

    const authService = new AuthService(db, logger);
    const capeService = new CapeService(db, logger);
    const storeService = new StoreService(db, logger);
    const paymentService = new CutLuyPaymentService(db, logger);

    backendContext = {
      db,
      logger,
      authService,
      capeService,
      storeService,
      paymentService,
    };

    const expressApp = createPaymentServer(db, logger, paymentService, authService, capeService, storeService);
    expressApp.get('/', (_req: any, res: any) => {
      res.json({ ok: true, service: 'VORTEX CLIENT API', version: '1.0.0' });
    });
    paymentServer = expressApp.listen(4000, () => {
      console.log('[Backend] VORTEX REST API & CutLuy Payment Server listening on http://localhost:4000');
    });

    paymentServer.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn('[Backend] Port 4000 in use; payment endpoints available via existing instance.');
      } else {
        console.error('[Backend] Express server error:', err);
      }
    });
  } catch (e: any) {
    console.warn('[Backend] Initialized with embedded IPC fallback handler:', e.message);
  }
}

function resolvePreloadPath(): string {
  const candidates = [
    path.join(__dirname, 'preload.js'),
    path.join(__dirname, 'dist-electron', 'preload.js'),
    path.join(app.getAppPath(), 'dist-electron', 'preload.js'),
    path.join(app.getAppPath(), 'preload.js'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return path.join(__dirname, 'preload.js');
}

function resolveIndexHtmlPath(): string {
  const candidates = [
    path.join(__dirname, '../dist/index.html'),
    path.join(__dirname, 'dist/index.html'),
    path.join(app.getAppPath(), 'dist', 'index.html'),
    path.join(app.getAppPath(), 'index.html'),
    path.join(process.resourcesPath || '', 'app.asar', 'dist', 'index.html'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return path.join(app.getAppPath(), 'dist', 'index.html');
}

function resolveIconPath(): string {
  const iconCandidates = [
    path.join(__dirname, '../build/icon.ico'),
    path.join(app.getAppPath(), 'build/icon.ico'),
    path.join(__dirname, '../build/icon.png'),
    path.join(app.getAppPath(), 'build/icon.png'),
    path.join(__dirname, '../public/favicon.ico'),
    path.join(app.getAppPath(), 'public/favicon.ico'),
  ];
  for (const p of iconCandidates) {
    if (fs.existsSync(p)) return p;
  }
  return path.join(__dirname, '../build/icon.ico');
}

function createWindow() {
  const iconPath = resolveIconPath();
  const winIcon = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : undefined;
  const preloadPath = resolvePreloadPath();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    frame: false, // Custom 48px draggable top bar
    icon: winIcon && !winIcon.isEmpty() ? winIcon : iconPath,
    backgroundColor: '#0B0B10',
    show: false,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: false, // Prevents CORS / file:// blocks on module scripts, local textures & API
      allowRunningInsecureContent: true,
    },
  });

  if (winIcon && !winIcon.isEmpty()) {
    mainWindow.setIcon(winIcon);
  }

  // Register all system IPC handlers with backend context
  registerAllIpcHandlers(mainWindow, engine, backendContext);

  const localHtmlPath = resolveIndexHtmlPath();
  const isDev = !app.isPackaged && (process.env.NODE_ENV === 'development' || !!process.env.VITE_DEV_SERVER_URL);
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

  // Fallback to local bundled index.html on failure to avoid black screen
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Electron] Renderer failed to load (${errorCode}): ${errorDescription} at ${validatedURL}`);
    if (fs.existsSync(localHtmlPath) && !validatedURL.includes('index.html')) {
      console.log(`[Electron] Falling back to local file: ${localHtmlPath}`);
      mainWindow?.loadFile(localHtmlPath);
    }
  });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    // Filter out standard development security guidance notices
    if (message.includes('Electron Security Warning') || message.includes('Content-Security-Policy')) {
      return;
    }
    if (level >= 2) {
      console.warn(`[Renderer Warning/Error] ${message} (${sourceId}:${line})`);
    }
  });

  // Keyboard shortcuts: F12 for DevTools, F5 / Ctrl+R to reload
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      mainWindow?.webContents.toggleDevTools();
    }
    if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      mainWindow?.webContents.reload();
    }
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('[Electron] Renderer process gone:', details.reason);
    if (details.reason !== 'clean-exit' && details.reason !== 'killed') {
      mainWindow?.webContents.reload();
    }
  });

  if (app.isPackaged) {
    mainWindow.loadFile(localHtmlPath).catch((err) => {
      console.error('[Electron] Failed to load localHtmlPath, falling back to relative dist/index.html:', err);
      mainWindow?.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
    });
  } else if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL).catch(() => {
      mainWindow?.loadFile(localHtmlPath);
    });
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

  // Safety timer: ensure window is revealed even if GPU frame paint is delayed
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 1000);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  // Set up default session Content Security Policy response headers
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self' 'unsafe-inline' data: blob: file:; " +
          "script-src 'self' 'unsafe-inline' data: blob: file:; " +
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
          "font-src 'self' data: https://fonts.gstatic.com; " +
          "img-src 'self' data: blob: file: https: http:; " +
          "connect-src 'self' data: blob: file: http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:* https://cutluy.com https://api.modrinth.com https://cdn.modrinth.com https://piston-meta.mojang.com https://launchermeta.mojang.com https://meta.fabricmc.net https://api.qrserver.com https://mc-heads.net; " +
          "media-src 'self' data: blob: file:; " +
          "worker-src 'self' blob:; " +
          "object-src 'none';"
        ],
      },
    });
  });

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
