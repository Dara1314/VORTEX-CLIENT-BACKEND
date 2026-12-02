const fs = require('fs');
let code = fs.readFileSync('electron/preload.ts', 'utf8');

const oldVersionsBlock = `  versions: {
    getMods: (profileId?: string) => ipcRenderer.invoke('versions:getMods', profileId),
    installMod: (payload: any) => ipcRenderer.invoke('versions:installMod', payload),
    toggleMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:toggleMod', { profileId, filename }),
    deleteMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:deleteMod', { profileId, filename }),
    importLocalMod: (profileId?: string) => ipcRenderer.invoke('versions:importLocalMod', profileId),
    openModsFolder: (profileId?: string) => ipcRenderer.invoke('versions:openModsFolder', profileId),
    getModCounts: () => ipcRenderer.invoke('versions:getModCounts'),
  },`;

const newVersionsBlock = `  versions: {
    getAvailable: () => ipcRenderer.invoke('versions:getAvailable'),
    installVersion: (data: { versionId: string; loader?: string }) => ipcRenderer.invoke('versions:installVersion', data),
    getMods: (profileId?: string) => ipcRenderer.invoke('versions:getMods', profileId),
    installMod: (payload: any) => ipcRenderer.invoke('versions:installMod', payload),
    toggleMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:toggleMod', { profileId, filename }),
    deleteMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:deleteMod', { profileId, filename }),
    importLocalMod: (profileId?: string) => ipcRenderer.invoke('versions:importLocalMod', profileId),
    openModsFolder: (profileId?: string) => ipcRenderer.invoke('versions:openModsFolder', profileId),
    getModCounts: () => ipcRenderer.invoke('versions:getModCounts'),
  },`;

if (code.includes(oldVersionsBlock)) {
  code = code.replace(oldVersionsBlock, newVersionsBlock);
}

const oldModsBlock = `  // Mods & Modrinth
  mods: {
    getInstalled: () => ipcRenderer.invoke('mods:getInstalled'),
    toggle: (filename: string) => ipcRenderer.invoke('mods:toggle', filename),
    importLocal: () => ipcRenderer.invoke('mods:importLocal'),
    delete: (filename: string) => ipcRenderer.invoke('mods:delete', filename),
    openFolder: () => ipcRenderer.invoke('mods:openFolder'),
    searchModrinth: (params?: any) => ipcRenderer.invoke('mods:searchModrinth', params),
    getModrinthVersions: (projectIdOrSlug: string, loader?: string, version?: string) => ipcRenderer.invoke('mods:getModrinthVersions', projectIdOrSlug, loader, version),
    installModrinth: (payload: any) => ipcRenderer.invoke('mods:installModrinth', payload),
  },`;

const newModsBlock = `  // Mods & Modrinth
  mods: {
    getInstalled: (profileId?: string) => ipcRenderer.invoke('mods:getInstalled', profileId),
    toggle: (payload: string | { filename: string; profileId?: string }) => ipcRenderer.invoke('mods:toggle', payload),
    importLocal: (profileId?: string) => ipcRenderer.invoke('mods:importLocal', profileId),
    delete: (payload: string | { filename: string; profileId?: string }) => ipcRenderer.invoke('mods:delete', payload),
    openFolder: (profileId?: string) => ipcRenderer.invoke('mods:openFolder', profileId),
    searchModrinth: (params?: any) => ipcRenderer.invoke('mods:searchModrinth', params),
    getModrinthVersions: (projectIdOrSlug: string, loader?: string, version?: string) => ipcRenderer.invoke('mods:getModrinthVersions', projectIdOrSlug, loader, version),
    installModrinth: (payload: any) => ipcRenderer.invoke('mods:installModrinth', payload),
    checkConflicts: (profileId: string) => ipcRenderer.invoke('mods:checkConflicts', profileId),
    resolveDependencies: (data: { profileId: string; projectId: string }) => ipcRenderer.invoke('mods:resolveDependencies', data),
    backupProfile: (profileId: string) => ipcRenderer.invoke('mods:backupProfile', profileId),
  },

  modpacks: {
    export: (profileId: string) => ipcRenderer.invoke('modpacks:export', profileId),
    import: () => ipcRenderer.invoke('modpacks:import'),
  },`;

if (code.includes(oldModsBlock)) {
  code = code.replace(oldModsBlock, newModsBlock);
}

fs.writeFileSync('electron/preload.ts', code, 'utf8');
console.log('Successfully updated electron/preload.ts');
