import { contextBridge, ipcRenderer } from 'electron';

export const vortexAPI = {
  // Frameless Window Control
  windowControl: (action: 'minimize' | 'maximize' | 'close' | 'isMaximized') => 
    ipcRenderer.invoke('window:control', action),

  // Vortex Launcher Account
  vortexAuth: {
    register: (data: any) => ipcRenderer.invoke('vortexAuth:register', data),
    login: (data: any) => ipcRenderer.invoke('vortexAuth:login', data),
    logout: () => ipcRenderer.invoke('vortexAuth:logout'),
    getSession: () => ipcRenderer.invoke('vortexAuth:getSession'),
    verifyEmail: (data: any) => ipcRenderer.invoke('vortexAuth:verifyEmail', data),
    resetPassword: (data: any) => ipcRenderer.invoke('vortexAuth:resetPassword', data),
  },

  // Minecraft & Vortex Auth
  mcAuth: {
    getAccounts: () => ipcRenderer.invoke('mcAuth:getAccounts'),
    selectAccount: (accountId: string) => ipcRenderer.invoke('mcAuth:selectAccount', accountId),
    addOfflineAccount: (username: string) => ipcRenderer.invoke('mcAuth:addOfflineAccount', username),
    removeAccount: (accountId: string) => ipcRenderer.invoke('mcAuth:removeAccount', accountId),
    startMicrosoftAuth: () => ipcRenderer.invoke('mcAuth:startMicrosoftAuth'),
    pollMicrosoftToken: (deviceCode: string) => ipcRenderer.invoke('mcAuth:pollMicrosoftToken', deviceCode),
    validateAccount: (accountId: string) => ipcRenderer.invoke('mcAuth:validateAccount', accountId),
    addPremiumAccountDirect: (payload: { msAccessToken: string; msRefreshToken?: string }) => ipcRenderer.invoke('mcAuth:addPremiumAccountDirect', payload),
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

  // Profiles & Versions
  profiles: {
    getAll: () => ipcRenderer.invoke('profiles:getAll'),
    create: (profile: any) => ipcRenderer.invoke('profiles:create', profile),
    update: (profile: any) => ipcRenderer.invoke('profiles:update', profile),
    delete: (id: string) => ipcRenderer.invoke('profiles:delete', id),
    duplicate: (id: string) => ipcRenderer.invoke('profiles:duplicate', id),
    openFolder: (path?: string) => ipcRenderer.invoke('profiles:openFolder', path),
    getMods: (profileId?: string) => ipcRenderer.invoke('versions:getMods', profileId),
    installMod: (payload: any) => ipcRenderer.invoke('versions:installMod', payload),
    toggleMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:toggleMod', { profileId, filename }),
    deleteMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:deleteMod', { profileId, filename }),
    importLocalMod: (profileId?: string) => ipcRenderer.invoke('versions:importLocalMod', profileId),
    openModsFolder: (profileId?: string) => ipcRenderer.invoke('versions:openModsFolder', profileId),
    getModCounts: () => ipcRenderer.invoke('versions:getModCounts'),
  },

  versions: {
    getAvailable: () => ipcRenderer.invoke('versions:getAvailable'),
    installVersion: (data: { versionId: string; loader?: string }) => ipcRenderer.invoke('versions:installVersion', data),
    getMods: (profileId?: string) => ipcRenderer.invoke('versions:getMods', profileId),
    installMod: (payload: any) => ipcRenderer.invoke('versions:installMod', payload),
    toggleMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:toggleMod', { profileId, filename }),
    deleteMod: (profileId: string, filename: string) => ipcRenderer.invoke('versions:deleteMod', { profileId, filename }),
    importLocalMod: (profileId?: string) => ipcRenderer.invoke('versions:importLocalMod', profileId),
    openModsFolder: (profileId?: string) => ipcRenderer.invoke('versions:openModsFolder', profileId),
    getModCounts: () => ipcRenderer.invoke('versions:getModCounts'),
  },

  // Dedicated Fabric Engine
  fabric: {
    getGameVersions: () => ipcRenderer.invoke('fabric:getGameVersions'),
    getLoaderVersions: (gameVersion: string) => ipcRenderer.invoke('fabric:getLoaderVersions', gameVersion),
    install: (data: { gameVersion: string; loaderVersion: string }) => ipcRenderer.invoke('fabric:install', data),
    checkApi: (profileId: string) => ipcRenderer.invoke('fabric:checkApi', profileId),
    installApi: (profileId: string) => ipcRenderer.invoke('fabric:installApi', profileId),
  },

  // Mods & Modrinth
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
  },

  // Modrinth Universal Content Hub (Resource Packs, Shaders, Modpacks, Plugins, Data Packs, Mods)
  content: {
    searchModrinth: (params: any) => ipcRenderer.invoke('content:searchModrinth', params),
    install: (payload: any) => ipcRenderer.invoke('content:install', payload),
    getInstalled: (projectType: string) => ipcRenderer.invoke('content:getInstalled', projectType),
    toggle: (projectType: string, filename: string) => ipcRenderer.invoke('content:toggle', { projectType, filename }),
    delete: (projectType: string, filename: string) => ipcRenderer.invoke('content:delete', { projectType, filename }),
    openFolder: (projectType: string) => ipcRenderer.invoke('content:openFolder', projectType),
    importLocal: (projectType: string) => ipcRenderer.invoke('content:importLocal', projectType),
    getVersions: (projectIdOrSlug: string, loader?: string, version?: string) => 
      ipcRenderer.invoke('mods:getModrinthVersions', projectIdOrSlug, loader, version),
  },

  // Cosmetics & Capes
  capes: {
    getMyCapes: () => ipcRenderer.invoke('capes:getMyCapes'),
    equip: (capeId: string) => ipcRenderer.invoke('capes:equip', capeId),
    unequip: () => ipcRenderer.invoke('capes:unequip'),
    uploadCustom: () => ipcRenderer.invoke('capes:uploadCustom'),
    deleteCustom: (capeId: string) => ipcRenderer.invoke('capes:deleteCustom', capeId),
    getSettings: () => ipcRenderer.invoke('capes:getSettings'),
    updateSettings: (settings: any) => ipcRenderer.invoke('capes:updateSettings', settings),
  },

  // Store & V-Coin Top-Up (Server Authoritative)
  store: {
    getCoinPackages: () => ipcRenderer.invoke('store:getCoinPackages'),
    getCategories: () => ipcRenderer.invoke('store:getCategories'),
    getProducts: (filters?: any) => ipcRenderer.invoke('store:getProducts', filters),
    getProductById: (data: { id: string; userId?: string }) => ipcRenderer.invoke('store:getProductById', data),
    purchaseProduct: (data: { productId: string; userId?: string; idempotencyKey?: string }) => 
      ipcRenderer.invoke('store:purchaseProduct', data),
    getInventory: (data?: { userId?: string; category?: string }) => ipcRenderer.invoke('store:getInventory', data),
    equipItem: (data: { userId?: string; itemId: string }) => ipcRenderer.invoke('store:equipItem', data),
    unequipItem: (data: { userId?: string; itemId: string }) => ipcRenderer.invoke('store:unequipItem', data),
    getPurchases: (userId?: string) => ipcRenderer.invoke('store:getPurchases', userId),
    getWallet: (userId?: string) => ipcRenderer.invoke('store:getWallet', userId),
    createPaymentOrder: (pack: any) => ipcRenderer.invoke('store:createPaymentOrder', pack),
    checkPaymentStatus: (orderId: string) => ipcRenderer.invoke('store:checkPaymentStatus', orderId),
    confirmPayment: (data: { orderId: string; pack?: any }) => ipcRenderer.invoke('store:confirmPayment', data),
    reconcilePayments: () => ipcRenderer.invoke('store:reconcilePayments'),
    getPaymentUsage: () => ipcRenderer.invoke('store:getPaymentUsage'),
    getPaymentHistory: () => ipcRenderer.invoke('store:getPaymentHistory'),
    cancelPaymentOrder: (orderId: string) => ipcRenderer.invoke('store:cancelPaymentOrder', orderId),
    openCheckoutUrl: (url: string) => ipcRenderer.invoke('store:openCheckoutUrl', url),
    purchaseItem: (item: any) => ipcRenderer.invoke('store:purchaseItem', item),
  },

  adminStore: {
    getProducts: () => ipcRenderer.invoke('adminStore:getProducts'),
    createProduct: (data: any) => ipcRenderer.invoke('adminStore:createProduct', data),
    updateProduct: (data: { id: string; data: any }) => ipcRenderer.invoke('adminStore:updateProduct', data),
    deleteProduct: (id: string) => ipcRenderer.invoke('adminStore:deleteProduct', id),
    getPurchases: (limit?: number) => ipcRenderer.invoke('adminStore:getPurchases', limit),
    refundPurchase: (data: { adminUserId?: string; purchaseId: string }) => ipcRenderer.invoke('adminStore:refundPurchase', data),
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
    getModrinthOnline: () => ipcRenderer.invoke('servers:getModrinthOnline'),
    addFromModrinth: (server: any) => ipcRenderer.invoke('servers:addFromModrinth', server),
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

  // VORTEX F1 In-Game Mod Manager & Config Sync
  vortexMod: {
    getStatus: (gameDir?: string) => ipcRenderer.invoke('vortexMod:getStatus', gameDir),
    install: (gameDir?: string) => ipcRenderer.invoke('vortexMod:install', gameDir),
    update: (gameDir?: string) => ipcRenderer.invoke('vortexMod:update', gameDir),
    repair: (gameDir?: string) => ipcRenderer.invoke('vortexMod:repair', gameDir),
    remove: (gameDir: string | undefined, confirmed: boolean) => ipcRenderer.invoke('vortexMod:remove', { gameDir, confirmed }),
    getConfigBundle: (gameDir?: string) => ipcRenderer.invoke('vortexMod:getConfigBundle', gameDir),
    saveConfigBundle: (gameDir: string | undefined, payload: any) => ipcRenderer.invoke('vortexMod:saveConfigBundle', { gameDir, payload }),
    resetConfigs: (gameDir: string | undefined, confirmed: boolean) => ipcRenderer.invoke('vortexMod:resetConfigs', { gameDir, confirmed }),
    getDebug: (gameDir?: string) => ipcRenderer.invoke('vortexMod:getDebug', gameDir),
    exportProfileJson: (jsonContent: string, profileName: string) => ipcRenderer.invoke('vortexMod:exportProfileJson', { jsonContent, profileName }),
    importProfileJson: () => ipcRenderer.invoke('vortexMod:importProfileJson'),
    openConfigFolder: (gameDir?: string) => ipcRenderer.invoke('vortexMod:openConfigFolder', gameDir),
  },
};

// Expose on vortexAPI (requested), vortexApi, and electronAPI for maximum compatibility
contextBridge.exposeInMainWorld('vortexAPI', vortexAPI);
contextBridge.exposeInMainWorld('vortexApi', vortexAPI);
contextBridge.exposeInMainWorld('electronAPI', vortexAPI);

export type VortexAPI = typeof vortexAPI;
