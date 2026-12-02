const fs = require('fs');

let code = fs.readFileSync('electron/ipcHandlers.ts', 'utf8');

// 1. Add import
if (!code.includes('VortexVersionManager')) {
  code = code.replace(
    "import { VortexMinecraftEngine, LaunchOptions } from './minecraft';",
    "import { VortexMinecraftEngine, LaunchOptions } from './minecraft';\nimport { VortexVersionManager } from './services/vortexVersionManager';"
  );
}

// 2. Instantiate vortexVersionManager inside registerAllIpcHandlers
if (!code.includes('const versionManager = new VortexVersionManager')) {
  code = code.replace(
    "const capesFile = path.join(rootDir, 'capes.json');",
    "const capesFile = path.join(rootDir, 'capes.json');\n  const versionManager = new VortexVersionManager(rootDir);"
  );
}

// 3. Update getProfileModsDir helper to use profile's independent directory
const oldHelper = `  function getProfileModsDir(profileId?: string): string {
    const profiles = readJson<any[]>(profilesFile, []);
    const p = profiles.find(x => x.id === profileId);
    let target = '';
    if (p && p.gameDir && fs.existsSync(p.gameDir)) {
      target = path.join(p.gameDir, 'mods');
    } else if (p && p.id && p.id.startsWith('prof-mp-')) {
      target = path.join(engine.getRootDir(), 'instances', (p.slug || p.id).replace('prof-mp-', ''), 'mods');
    } else {
      target = engine.getModsDir();
    }
    if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
    return target;
  }`;

const newHelper = `  function getProfileModsDir(profileId?: string): string {
    const profiles = readJson<any[]>(profilesFile, []);
    const p = profiles.find(x => x.id === profileId);
    let target = '';
    if (p) {
      target = versionManager.getProfileModsDir(p);
    } else {
      target = engine.getModsDir();
    }
    if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
    return target;
  }`;

if (code.includes(oldHelper)) {
  code = code.replace(oldHelper, newHelper);
}

// 4. Update profiles:create to automatically initialize independent profile directory
const oldCreate = `  ipcMain.handle('profiles:create', (_, profile: any) => {
    const profiles = readJson<any[]>(profilesFile, []);
    const newProfile = {
      ...profile,
      id: 'profile-' + Date.now(),
      gameDir: profile.gameDir || engine.getGameDir(),
    };
    profiles.push(newProfile);
    writeJson(profilesFile, profiles);
    return { success: true, profile: newProfile };
  });`;

const newCreate = `  ipcMain.handle('profiles:create', (_, profile: any) => {
    const profiles = readJson<any[]>(profilesFile, []);
    const id = 'profile-' + Date.now();
    const profDir = versionManager.getProfileDir(id);
    const newProfile = {
      ...profile,
      id,
      gameDir: profile.gameDir || profDir,
    };
    profiles.push(newProfile);
    writeJson(profilesFile, profiles);
    return { success: true, profile: newProfile };
  });`;

if (code.includes(oldCreate)) {
  code = code.replace(oldCreate, newCreate);
}

// 5. Update profiles:duplicate to copy directory contents independently
const oldDuplicate = `  ipcMain.handle('profiles:duplicate', (_, id: string) => {
    const profiles = readJson<any[]>(profilesFile, []);
    const src = profiles.find(p => p.id === id);
    if (!src) return { success: false, error: 'Profile not found' };
    const copy = {
      ...src,
      id: 'profile-' + Date.now(),
      name: \`\${src.name} (Copy)\`,
      isDefault: false,
    };
    profiles.push(copy);
    writeJson(profilesFile, profiles);
    return { success: true, profile: copy };
  });`;

const newDuplicate = `  ipcMain.handle('profiles:duplicate', (_, id: string) => {
    const profiles = readJson<any[]>(profilesFile, []);
    const src = profiles.find(p => p.id === id);
    if (!src) return { success: false, error: 'Profile not found' };
    const newId = 'profile-' + Date.now();
    const newProfDir = versionManager.getProfileDir(newId);
    const srcMods = versionManager.getProfileModsDir(src);
    const newMods = path.join(newProfDir, 'mods');
    if (fs.existsSync(srcMods)) {
      for (const f of fs.readdirSync(srcMods)) {
        try { fs.copyFileSync(path.join(srcMods, f), path.join(newMods, f)); } catch {}
      }
    }
    const copy = {
      ...src,
      id: newId,
      name: \`\${src.name} (Copy)\`,
      gameDir: newProfDir,
      isDefault: false,
    };
    profiles.push(copy);
    writeJson(profilesFile, profiles);
    return { success: true, profile: copy };
  });`;

if (code.includes(oldDuplicate)) {
  code = code.replace(oldDuplicate, newDuplicate);
}

// 6. Update mods:getInstalled to accept optional profileId
const oldModsGetInstalled = `  ipcMain.handle('mods:getInstalled', () => {
    const modsDir = engine.getModsDir();`;

const newModsGetInstalled = `  ipcMain.handle('mods:getInstalled', (_, profileId?: string) => {
    const modsDir = getProfileModsDir(profileId);`;

if (code.includes(oldModsGetInstalled)) {
  code = code.replace(oldModsGetInstalled, newModsGetInstalled);
}

// 7. Update mods:toggle to accept optional profileId
const oldModsToggle = `  ipcMain.handle('mods:toggle', (_, filename: string) => {
    const modsDir = engine.getModsDir();`;

const newModsToggle = `  ipcMain.handle('mods:toggle', (_, payload: string | { filename: string; profileId?: string }) => {
    const filename = typeof payload === 'string' ? payload : payload.filename;
    const profileId = typeof payload === 'object' ? payload.profileId : undefined;
    const modsDir = getProfileModsDir(profileId);`;

if (code.includes(oldModsToggle)) {
  code = code.replace(oldModsToggle, newModsToggle);
}

// 8. Update mods:importLocal to accept optional profileId
const oldModsImport = `  ipcMain.handle('mods:importLocal', async () => {
    const res = await dialog.showOpenDialog(win!, {
      title: 'Select Minecraft Mod (.jar)',
      filters: [{ name: 'Minecraft Mod', extensions: ['jar'] }],
      properties: ['openFile', 'multiSelections'],
    });

    if (res.canceled || !res.filePaths.length) return { success: false, canceled: true };

    const modsDir = engine.getModsDir();`;

const newModsImport = `  ipcMain.handle('mods:importLocal', async (_, profileId?: string) => {
    const res = await dialog.showOpenDialog(win!, {
      title: 'Select Minecraft Mod (.jar)',
      filters: [{ name: 'Minecraft Mod', extensions: ['jar'] }],
      properties: ['openFile', 'multiSelections'],
    });

    if (res.canceled || !res.filePaths.length) return { success: false, canceled: true };

    const modsDir = getProfileModsDir(profileId);`;

if (code.includes(oldModsImport)) {
  code = code.replace(oldModsImport, newModsImport);
}

// 9. Update mods:delete to accept optional profileId
const oldModsDelete = `  ipcMain.handle('mods:delete', (_, filename: string) => {
    const modsDir = engine.getModsDir();`;

const newModsDelete = `  ipcMain.handle('mods:delete', (_, payload: string | { filename: string; profileId?: string }) => {
    const filename = typeof payload === 'string' ? payload : payload.filename;
    const profileId = typeof payload === 'object' ? payload.profileId : undefined;
    const modsDir = getProfileModsDir(profileId);`;

if (code.includes(oldModsDelete)) {
  code = code.replace(oldModsDelete, newModsDelete);
}

// 10. Update mods:openFolder to accept optional profileId
const oldModsOpenFolder = `  ipcMain.handle('mods:openFolder', () => {
    shell.openPath(engine.getModsDir());
    return { success: true };
  });`;

const newModsOpenFolder = `  ipcMain.handle('mods:openFolder', (_, profileId?: string) => {
    const dir = getProfileModsDir(profileId);
    shell.openPath(dir);
    return { success: true };
  });`;

if (code.includes(oldModsOpenFolder)) {
  code = code.replace(oldModsOpenFolder, newModsOpenFolder);
}

// 11. Update mods:installModrinth to accept optional profileId and resolve dependencies
const oldModsInstallModrinth = `  ipcMain.handle('mods:installModrinth', async (_, payload: {
    projectId: string;
    versionId?: string;
    fileUrl?: string;
    filename?: string;
    title?: string;
    iconUrl?: string;
    slug?: string;
    author?: string;
    category?: string;
    loader?: string;
    gameVersion?: string;
  }) => {
    try {
      const modsDir = engine.getModsDir();`;

const newModsInstallModrinth = `  ipcMain.handle('mods:installModrinth', async (_, payload: {
    projectId: string;
    profileId?: string;
    versionId?: string;
    fileUrl?: string;
    filename?: string;
    title?: string;
    iconUrl?: string;
    slug?: string;
    author?: string;
    category?: string;
    loader?: string;
    gameVersion?: string;
  }) => {
    try {
      const modsDir = getProfileModsDir(payload.profileId);`;

if (code.includes(oldModsInstallModrinth)) {
  code = code.replace(oldModsInstallModrinth, newModsInstallModrinth);
}

// 12. Add new IPC endpoints right before final closing bracket
const additionalIpcEndpoints = `
  // ============================================================
  // MINECRAFT VERSION MANAGER & MOD LIFECYCLE IPC
  // ============================================================
  ipcMain.handle('versions:getAvailable', async () => {
    try {
      const installed = engine.getInstalledVersions();
      const versions = await versionManager.getVersionsList(installed);
      return { success: true, versions };
    } catch (e: any) {
      return { success: false, error: e.message, versions: [] };
    }
  });

  ipcMain.handle('versions:installVersion', async (_, { versionId, loader }: { versionId: string; loader?: string }) => {
    try {
      const progressCb = (step: string, percent: number, details?: string) => {
        win?.webContents.send('download:progress', { step, percent, details });
      };
      const logCb = (log: string) => {
        win?.webContents.send('launch:log', log);
      };
      await engine.ensureClientJar(versionId, progressCb, logCb);
      if (loader && loader.toLowerCase() === 'fabric') {
        await engine.installFabricLoader(versionId, progressCb, logCb);
      }
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('mods:checkConflicts', async (_, profileId: string) => {
    try {
      const profiles = readJson<any[]>(profilesFile, []);
      const profile = profiles.find(p => p.id === profileId) || {
        id: 'default',
        name: 'Default',
        version: '1.21.4',
        loader: 'fabric'
      };
      const modsDir = getProfileModsDir(profileId);
      if (!fs.existsSync(modsDir)) return { success: true, conflicts: [] };

      const files = fs.readdirSync(modsDir);
      const modItems: any[] = [];

      for (const f of files) {
        if (!f.endsWith('.jar') && !f.endsWith('.jar.disabled')) continue;
        const fullPath = path.join(modsDir, f);
        const inspected = versionManager.inspectModJar(fullPath);
        modItems.push({
          filename: f,
          name: inspected?.name || f,
          modId: inspected?.modId || f,
          version: inspected?.version || '1.0.0',
          mcVersion: inspected?.mcVersion || 'Any',
          loader: inspected?.loader || 'universal',
          isEnabled: f.endsWith('.jar'),
          dependencies: inspected?.dependencies || [],
        });
      }

      const conflicts = versionManager.detectConflicts(profile, modItems);
      return { success: true, conflicts };
    } catch (e: any) {
      return { success: false, error: e.message, conflicts: [] };
    }
  });

  ipcMain.handle('mods:resolveDependencies', async (_, { profileId, projectId }: { profileId: string; projectId: string }) => {
    try {
      const profiles = readJson<any[]>(profilesFile, []);
      const profile = profiles.find(p => p.id === profileId) || {
        id: 'default',
        name: 'Default',
        version: '1.21.4',
        loader: 'fabric'
      };
      const res = await versionManager.resolveAndInstallDependencies(profile, projectId, (status) => {
        win?.webContents.send('download:progress', { step: status, percent: 50 });
      });
      return { success: true, ...res };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('mods:backupProfile', async (_, profileId: string) => {
    try {
      const profiles = readJson<any[]>(profilesFile, []);
      const profile = profiles.find(p => p.id === profileId);
      if (!profile) return { success: false, error: 'Profile not found' };
      const backupPath = versionManager.createModBackup(profile);
      return { success: true, backupPath };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('modpacks:export', async (_, profileId: string) => {
    try {
      const profiles = readJson<any[]>(profilesFile, []);
      const profile = profiles.find(p => p.id === profileId);
      if (!profile) return { success: false, error: 'Profile not found' };

      const saveRes = await dialog.showSaveDialog(win!, {
        title: 'Export Modpack (.zip)',
        defaultPath: \`\${profile.name.replace(/[^a-zA-Z0-9_-]/g, '_')}-modpack.zip\`,
        filters: [{ name: 'Modpack Archive', extensions: ['zip'] }],
      });

      if (saveRes.canceled || !saveRes.filePath) return { success: false, canceled: true };
      await versionManager.exportModpack(profile, saveRes.filePath);
      return { success: true, path: saveRes.filePath };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('modpacks:import', async () => {
    try {
      const openRes = await dialog.showOpenDialog(win!, {
        title: 'Import Modpack (.zip)',
        filters: [{ name: 'Modpack Archive', extensions: ['zip', 'mrpack'] }],
        properties: ['openFile'],
      });

      if (openRes.canceled || !openRes.filePaths.length) return { success: false, canceled: true };
      const zipPath = openRes.filePaths[0];

      const newProfile = await versionManager.importModpackZip(zipPath, (step) => {
        win?.webContents.send('download:progress', { step, percent: 50 });
      });

      const profiles = readJson<any[]>(profilesFile, []);
      profiles.push(newProfile);
      writeJson(profilesFile, profiles);

      return { success: true, profile: newProfile };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });
}
`;

if (!code.includes("'versions:getAvailable'")) {
  code = code.replace(/\n\}\s*$/, '\n' + additionalIpcEndpoints);
}

fs.writeFileSync('electron/ipcHandlers.ts', code, 'utf8');
console.log('Successfully updated electron/ipcHandlers.ts');
