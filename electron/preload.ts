import { contextBridge, ipcRenderer } from 'electron';

export const vortexAPI = {
  // Frameless Window Control
  windowControl: (action: 'minimize' | 'maximize' | 'close' | 'isMaximized') => 
    ipcRenderer.invoke('window:control', action),

  // Minecraft & Vortex Auth
  mcAuth: {
    getAccounts: () => ipcRenderer.invoke('mcAuth:getAccounts'),
    selectAccount: (accountId: string) => ipcRenderer.invoke('mcAuth:selectAccount', accountId),
    addOfflineAccount: (username: string) => ipcRenderer.invoke('mcAuth:addOfflineAccount', username),
    removeAccount: (accountId: string) => ipcRenderer.invoke('mcAuth:removeAccount', accountId),
    startMicrosoftAuth: () => ipcRenderer.invoke('mcAuth:startMicrosoftAuth'),
  },

  // Game Engine & Launch
  launch: {
    start: (options: any) => ipcRenderer.invoke('launch:start', options),
    kill: () => ipcRenderer.invoke('launch:kill'),
    getStatus: () => ipcRenderer.invoke('launch:getStatus'),
    onProgress: (callback: (data: { step: string; percent: number; details?: string }) => void) => {
      const handler = (_: any, data: any) => callback(data);
      ipcRenderer.on('launch:progress', handler);
      return () => ipcRenderer.removeListener('launch:progress', handler);
    },
    onLog: (callback: (log: string) => void) => {
      const handler = (_: any, log: string) => callback(log);
      ipcRenderer.on('launch:log', handler);
      return () => ipcRenderer.removeListener('launch:log', handler);
    },
    onStarted: (callback: (data: { pid?: number }) => void) => {
      const handler = (_: any, data: any) => callback(data);
      ipcRenderer.on('launch:started', handler);
      return () => ipcRenderer.removeListener('launch:started', handler);
    },
    onStopped: (callback: (data: { code?: number }) => void) => {
      const handler = (_: any, data: any) => callback(data);
      ipcRenderer.on('launch:stopped', handler);
      return () => ipcRenderer.removeListener('launch:stopped', handler);
    },
  },

  // Profiles
  profiles: {
    getAll: () => ipcRenderer.invoke('profiles:getAll'),
    create: (profile: any) => ipcRenderer.invoke('profiles:create', profile),
    update: (profile: any) => ipcRenderer.invoke('profiles:update', profile),
    delete: (id: string) => ipcRenderer.invoke('profiles:delete', id),
    duplicate: (id: string) => ipcRenderer.invoke('profiles:duplicate', id),
    openFolder: (path?: string) => ipcRenderer.invoke('profiles:openFolder', path),
  },

  // Mods
  mods: {
    getInstalled: () => ipcRenderer.invoke('mods:getInstalled'),
    toggle: (filename: string) => ipcRenderer.invoke('mods:toggle', filename),
    importLocal: () => ipcRenderer.invoke('mods:importLocal'),
    delete: (filename: string) => ipcRenderer.invoke('mods:delete', filename),
    openFolder: () => ipcRenderer.invoke('mods:openFolder'),
  },

  // Cosmetics & Capes
  capes: {
    getMyCapes: () => ipcRenderer.invoke('capes:getMyCapes'),
    equip: (capeId: string) => ipcRenderer.invoke('capes:equip', capeId),
    uploadCustom: () => ipcRenderer.invoke('capes:uploadCustom'),
  },

  // Store & V-Coin Top-Up
  store: {
    getWallet: () => ipcRenderer.invoke('store:getWallet'),
    createPaymentOrder: (pack: any) => ipcRenderer.invoke('store:createPaymentOrder', pack),
    confirmPayment: (data: { orderId: string; pack: any }) => ipcRenderer.invoke('store:confirmPayment', data),
    purchaseItem: (item: any) => ipcRenderer.invoke('store:purchaseItem', item),
  },

  // Servers
  servers: {
    getAll: () => ipcRenderer.invoke('servers:getAll'),
    add: (server: any) => ipcRenderer.invoke('servers:add', server),
    edit: (server: any) => ipcRenderer.invoke('servers:edit', server),
    delete: (id: string) => ipcRenderer.invoke('servers:delete', id),
    toggleFavorite: (id: string) => ipcRenderer.invoke('servers:toggleFavorite', id),
    copyIp: (ip: string) => ipcRenderer.invoke('servers:copyIp', ip),
    ping: (data: { ip: string; port?: number }) => ipcRenderer.invoke('servers:ping', data),
  },

  // Screenshots
  screenshots: {
    getAll: () => ipcRenderer.invoke('screenshots:getAll'),
    copy: (filePath: string) => ipcRenderer.invoke('screenshots:copy', filePath),
    delete: (filePath: string) => ipcRenderer.invoke('screenshots:delete', filePath),
    openFolder: () => ipcRenderer.invoke('screenshots:openFolder'),
  },

  // Settings
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    update: (settings: any) => ipcRenderer.invoke('settings:update', settings),
    browseJava: () => ipcRenderer.invoke('settings:browseJava'),
    browseGameDir: () => ipcRenderer.invoke('settings:browseGameDir'),
    resetData: () => ipcRenderer.invoke('settings:resetData'),
    getSystemInfo: () => ipcRenderer.invoke('settings:getSystemInfo'),
  },
};

// Expose on vortexAPI (requested), vortexApi, and electronAPI for maximum compatibility
contextBridge.exposeInMainWorld('vortexAPI', vortexAPI);
contextBridge.exposeInMainWorld('vortexApi', vortexAPI);
contextBridge.exposeInMainWorld('electronAPI', vortexAPI);

export type VortexAPI = typeof vortexAPI;
