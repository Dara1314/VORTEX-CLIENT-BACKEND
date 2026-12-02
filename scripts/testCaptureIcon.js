const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    frame: false,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      preload: path.join(__dirname, '../preload.js'),
    },
  });

  const indexPath = path.join(__dirname, '../dist/index.html');
  await win.loadFile(indexPath);

  // Wait 3 seconds for React hydration, images, and fonts to render
  await new Promise(r => setTimeout(r, 3000));

  // Capture full page
  const image = await win.webContents.capturePage();
  const outPath = 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/vortex_new_icon_verified.png';
  fs.writeFileSync(outPath, image.toPNG());
  console.log('Successfully captured verification image to:', outPath);

  app.quit();
});
