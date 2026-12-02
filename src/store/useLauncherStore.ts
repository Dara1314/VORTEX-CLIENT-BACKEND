import { create } from 'zustand';
import { getAPI } from '../services/api';
import {
  Account,
  Profile,
  ModItem,
  ModrinthMod,
  CapeItem,
  CapeSettings,
  Wallet,
  ServerItem,
  ScreenshotItem,
  LauncherSettings,
  LaunchProgress,
  ToastNotification,
  LauncherNavTab,
} from '../types/launcher';

interface LauncherState {
  // Navigation
  activeTab: LauncherNavTab;
  setActiveTab: (tab: LauncherNavTab) => void;
  language: 'en' | 'km';
  setLanguage: (lang: 'en' | 'km') => void;

  // Accounts
  accounts: Account[];
  selectedAccount: Account | null;
  loadAccounts: () => Promise<void>;
  selectAccount: (id: string) => Promise<void>;
  addOfflineAccount: (username: string) => Promise<void>;
  removeAccount: (id: string) => Promise<void>;

  // Profiles
  profiles: Profile[];
  selectedProfile: Profile | null;
  profileModCounts: Record<string, number>;
  loadProfiles: () => Promise<void>;
  loadProfileModCounts: () => Promise<void>;
  setSelectedProfile: (profile: Profile) => void;
  createProfile: (profile: Partial<Profile>) => Promise<void>;
  updateProfile: (profile: Profile) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  duplicateProfile: (id: string) => Promise<void>;
  openProfileFolder: (path?: string) => Promise<void>;

  // Launching & Game Logs
  isLaunching: boolean;
  launchProgress: LaunchProgress | null;
  gameRunning: boolean;
  gameLogs: string[];
  showLogsDrawer: boolean;
  setShowLogsDrawer: (show: boolean) => void;
  launchGame: (serverOverride?: { ip: string; port?: number }) => Promise<void>;
  killGame: () => Promise<void>;
  appendLog: (log: string) => void;

  // Mods & Modrinth
  mods: ModItem[];
  modrinthMods: ModrinthMod[];
  isSearchingModrinth: boolean;
  installingModId: string | null;
  loadMods: (profileId?: string) => Promise<void>;
  toggleMod: (filename: string, profileId?: string) => Promise<void>;
  importMod: (profileId?: string) => Promise<void>;
  deleteMod: (filename: string, profileId?: string) => Promise<void>;
  openModsFolder: (profileId?: string) => Promise<void>;
  searchModrinth: (params?: { query?: string; loader?: string; version?: string; category?: string; index?: string }) => Promise<void>;
  installModrinthMod: (mod: ModrinthMod, loader?: string, gameVersion?: string, profileId?: string) => Promise<boolean>;
  checkConflicts: (profileId?: string) => Promise<any[]>;
  resolveDependencies: (projectId: string, profileId?: string) => Promise<boolean>;
  backupProfileMods: (profileId?: string) => Promise<string | null>;
  exportModpack: (profileId?: string) => Promise<string | null>;
  importModpack: () => Promise<boolean>;

  // Capes & Cosmetics
  capes: CapeItem[];
  equippedCape: CapeItem | null;
  capeSettings: CapeSettings;
  loadCapes: () => Promise<void>;
  equipCape: (id: string) => Promise<void>;
  unequipCape: () => Promise<void>;
  uploadCustomCape: () => Promise<void>;
  deleteCustomCape: (id: string) => Promise<void>;
  loadCapeSettings: () => Promise<void>;
  updateCapeSettings: (settings: Partial<CapeSettings>) => Promise<void>;

  // Store & V-Coins & Inventory
  wallet: Wallet | null;
  vCoins: number;
  inventory: any[];
  equippedPet: any | null;
  activeTopUpModal: any | null;
  setActiveTopUpModal: (pack: any | null) => void;
  loadWallet: () => Promise<void>;
  loadInventory: () => Promise<void>;
  equipStoreItem: (item: any) => Promise<void>;
  unequipStoreItem: (item: any) => Promise<void>;
  confirmTopUp: (orderId: string, pack: any) => Promise<void>;
  buyStoreItem: (item: any) => Promise<boolean>;

  // Servers
  servers: ServerItem[];
  loadServers: () => Promise<void>;
  addServer: (server: Partial<ServerItem>) => Promise<void>;
  editServer: (server: ServerItem) => Promise<void>;
  deleteServer: (id: string) => Promise<void>;
  toggleFavoriteServer: (id: string) => Promise<void>;
  copyServerIp: (ip: string) => Promise<void>;
  refreshServerPing: (id: string) => Promise<void>;

  // Screenshots
  screenshots: ScreenshotItem[];
  loadScreenshots: () => Promise<void>;
  copyScreenshot: (path: string) => Promise<void>;
  deleteScreenshot: (path: string) => Promise<void>;
  openScreenshotsFolder: () => Promise<void>;

  // Settings
  settings: LauncherSettings | null;
  systemInfo: any | null;
  loadSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<LauncherSettings>) => Promise<void>;
  browseJava: () => Promise<void>;
  browseGameDir: () => Promise<void>;
  resetLauncherData: () => Promise<void>;

  // Toasts & Modals
  toasts: ToastNotification[];
  addToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  removeToast: (id: string) => void;
  accountModalOpen: boolean;
  setAccountModalOpen: (open: boolean) => void;
  patchNotesModalOpen: boolean;
  setPatchNotesModalOpen: (open: boolean) => void;
}

export const useLauncherStore = create<LauncherState>((set, get) => ({
  activeTab: 'home',
  setActiveTab: (tab) => set({ activeTab: tab }),
  language: (localStorage.getItem('vortex_lang') as 'en' | 'km') || 'en',
  setLanguage: (language) => {
    localStorage.setItem('vortex_lang', language);
    set({ language });
  },

  // Accounts
  accounts: [],
  selectedAccount: null,
  loadAccounts: async () => {
    const api = getAPI();
    const data = await api.mcAuth.getAccounts();
    const accounts = data.accounts || [];
    const selected = accounts.find((a: Account) => a.id === data.selectedId) || accounts[0] || null;
    set({ accounts, selectedAccount: selected });
  },
  selectAccount: async (id: string) => {
    const api = getAPI();
    await api.mcAuth.selectAccount(id);
    const selected = get().accounts.find(a => a.id === id) || null;
    set({ selectedAccount: selected });
    get().addToast('info', 'Account Switched', `Logged in as ${selected?.username}`);
  },
  addOfflineAccount: async (username: string) => {
    const api = getAPI();
    const res = await api.mcAuth.addOfflineAccount(username);
    if (res.success) {
      await get().loadAccounts();
      get().addToast('success', 'Account Added', `Offline profile ${username} is ready to play.`);
    } else {
      get().addToast('error', 'Failed', res.error || 'Could not add account');
    }
  },
  removeAccount: async (id: string) => {
    const api = getAPI();
    await api.mcAuth.removeAccount(id);
    await get().loadAccounts();
    get().addToast('info', 'Account Removed', 'Account was successfully removed.');
  },

  // Profiles
  profiles: [],
  selectedProfile: null,
  profileModCounts: {},
  loadProfiles: async () => {
    const api = getAPI();
    const profiles = await api.profiles.getAll();
    const selected = profiles.find((p: Profile) => p.isDefault) || profiles[0] || null;
    set({ profiles, selectedProfile: selected });
    get().loadProfileModCounts();
  },
  loadProfileModCounts: async () => {
    try {
      const api = getAPI();
      const counts = await api.versions?.getModCounts?.() || {};
      set({ profileModCounts: counts });
    } catch {}
  },
  setSelectedProfile: (profile) => set({ selectedProfile: profile }),
  createProfile: async (profile) => {
    const api = getAPI();
    const res = await api.profiles.create(profile);
    if (res.success) {
      await get().loadProfiles();
      get().addToast('success', 'Profile Created', `Created profile "${profile.name}"`);
    }
  },
  updateProfile: async (profile) => {
    const api = getAPI();
    await api.profiles.update(profile);
    await get().loadProfiles();
    get().addToast('success', 'Profile Saved', 'Profile settings updated.');
  },
  deleteProfile: async (id) => {
    const api = getAPI();
    await api.profiles.delete(id);
    await get().loadProfiles();
    get().addToast('info', 'Profile Deleted', 'Profile removed.');
  },
  duplicateProfile: async (id) => {
    const api = getAPI();
    const res = await api.profiles.duplicate(id);
    if (res.success) {
      await get().loadProfiles();
      get().addToast('success', 'Duplicated', 'Profile duplicated successfully.');
    }
  },
  openProfileFolder: async (path) => {
    const api = getAPI();
    await api.profiles.openFolder(path);
  },

  // Launching & Logs
  isLaunching: false,
  launchProgress: null,
  gameRunning: false,
  gameLogs: [],
  showLogsDrawer: false,
  setShowLogsDrawer: (show) => set({ showLogsDrawer: show }),
  appendLog: (log) => {
    set(state => ({ gameLogs: [...state.gameLogs.slice(-400), log] }));
  },
  launchGame: async (serverOverride) => {
    const { selectedProfile, selectedAccount, settings, equippedCape, capeSettings } = get();
    if (!selectedProfile || !selectedAccount) {
      get().addToast('error', 'Cannot Launch', 'Please select a profile and player account first.');
      return;
    }

    set({ isLaunching: true, launchProgress: { step: 'Initializing launch engine...', percent: 5 } });
    const api = getAPI();

    const options = {
      version: selectedProfile.version,
      loader: selectedProfile.loader,
      loaderVersion: selectedProfile.loaderVersion,
      ram: selectedProfile.ram || settings?.ram || 4,
      javaPath: selectedProfile.javaPath || settings?.javaPath,
      jvmArguments: selectedProfile.jvmArguments || settings?.jvmArguments,
      gameDir: selectedProfile.gameDir,
      profileId: selectedProfile.id,
      safeMode: selectedProfile.safeMode,
      account: {
        username: selectedAccount.username,
        uuid: selectedAccount.uuid,
        token: (selectedAccount as any).accessToken || (selectedAccount as any).token,
        type: (selectedAccount as any).accountType || selectedAccount.type || 'offline',
      },
      server: serverOverride,
      equippedCapeId: equippedCape?.id,
      equippedCapeUrl: equippedCape?.textureUrl,
      capeEnabled: capeSettings?.enableCape !== false,
    };

    get().addToast('info', 'Starting Game', `Launching Minecraft ${options.version} (${options.loader})...`);

    const res = await api.launch.start(options);
    if (!res.success) {
      set({ isLaunching: false, launchProgress: null });
      get().addToast('error', 'Launch Error', res.error || 'Failed to start game process');
    }
  },
  killGame: async () => {
    const api = getAPI();
    await api.launch.kill();
    set({ gameRunning: false, isLaunching: false, launchProgress: null });
    get().addToast('info', 'Game Terminated', 'Minecraft process was stopped.');
  },

  // Mods & Modrinth
  mods: [],
  modrinthMods: [],
  isSearchingModrinth: false,
  installingModId: null,
  loadMods: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const mods = await api.mods.getInstalled(profId);
    set({ mods });
    await get().loadProfileModCounts();
  },
  toggleMod: async (filename, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.toggle({ filename, profileId: profId });
    if (res.success) {
      await get().loadMods(profId);
      get().addToast('info', 'Mod Updated', `${filename} is now ${res.isEnabled ? 'Enabled' : 'Disabled'}.`);
    }
  },
  importMod: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.importLocal(profId);
    if (res.success && res.imported?.length) {
      await get().loadMods(profId);
      get().addToast('success', 'Mods Imported', `Added ${res.imported.length} mod(s) to profile folder.`);
    }
  },
  deleteMod: async (filename, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.delete({ filename, profileId: profId });
    if (res.success) {
      await get().loadMods(profId);
      get().addToast('info', 'Mod Deleted', `Deleted ${filename}`);
    }
  },
  openModsFolder: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    await api.mods.openFolder(profId);
  },
  searchModrinth: async (params = {}) => {
    set({ isSearchingModrinth: true });
    try {
      const api = getAPI();
      const res = await api.mods.searchModrinth?.(params);
      if (res?.success) {
        set({ modrinthMods: res.hits || [] });
      }
    } catch (e: any) {
      console.error('Failed to search Modrinth:', e);
    } finally {
      set({ isSearchingModrinth: false });
    }
  },
  installModrinthMod: async (mod, loader = 'fabric', gameVersion = '1.21.4', profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    set({ installingModId: mod.id });
    try {
      const api = getAPI();
      const res = await api.mods.installModrinth?.({
        projectId: mod.id,
        profileId: profId,
        title: mod.title,
        slug: mod.slug,
        iconUrl: mod.iconUrl,
        author: mod.author,
        category: mod.categories?.[0] || 'Optimization',
        loader,
        gameVersion,
      });
      if (res?.success) {
        get().addToast('success', 'Mod Installed', `Downloaded ${res.filename} (${res.sizeMb} MB) directly into your profile mods folder.`);
        await get().loadMods(profId);
        // Automatically check and resolve dependencies if available
        await get().resolveDependencies(mod.id, profId);
        // Update local modrinth hit to installed
        set((state) => ({
          modrinthMods: state.modrinthMods.map((m) =>
            m.id === mod.id ? { ...m, isInstalled: true, installedFilename: res.filename } : m
          ),
        }));
        return true;
      } else {
        get().addToast('error', 'Installation Failed', res?.error || 'Could not download mod from Modrinth.');
        return false;
      }
    } catch (e: any) {
      get().addToast('error', 'Installation Error', e.message);
      return false;
    } finally {
      set({ installingModId: null });
    }
  },
  checkConflicts: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return [];
    const api = getAPI();
    const res = await api.mods.checkConflicts?.(profId);
    return res?.conflicts || [];
  },
  resolveDependencies: async (projectId, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return false;
    const api = getAPI();
    const res = await api.mods.resolveDependencies?.({ profileId: profId, projectId });
    if (res?.success && res.installed?.length) {
      get().addToast('success', 'Dependencies Installed', `Installed ${res.installed.length} required dependency: ${res.installed.join(', ')}`);
      await get().loadMods(profId);
      return true;
    }
    return false;
  },
  backupProfileMods: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return null;
    const api = getAPI();
    const res = await api.mods.backupProfile?.(profId);
    if (res?.success) {
      get().addToast('success', 'Backup Created', 'Saved profile mods snapshot.');
      return res.backupPath;
    }
    return null;
  },
  exportModpack: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return null;
    const api = getAPI();
    const res = await api.modpacks?.export(profId);
    if (res?.success) {
      get().addToast('success', 'Modpack Exported', `Saved modpack archive to ${res.path}`);
      return res.path;
    }
    return null;
  },
  importModpack: async () => {
    const api = getAPI();
    const res = await api.modpacks?.import();
    if (res?.success && res.profile) {
      await get().loadProfiles();
      get().setSelectedProfile(res.profile);
      get().addToast('success', 'Modpack Imported', `Created new profile: ${res.profile.name}`);
      return true;
    }
    return false;
  },

  // Capes & Cosmetics
  capes: [],
  equippedCape: null,
  capeSettings: {
    enableCape: true,
    showInThirdPerson: true,
    showInFirstPerson: false,
    capeAnimation: true,
    autoRefresh: true,
  },
  loadCapes: async () => {
    const api = getAPI();
    const capes = await api.capes.getMyCapes();
    const equipped = capes.find((c: CapeItem) => c.isEquipped) || null;
    set({ capes, equippedCape: equipped });
    await get().loadCapeSettings();
  },
  equipCape: async (id) => {
    const api = getAPI();
    const res = await api.capes.equip(id);
    if (res?.success) {
      await get().loadCapes();
      const cape = get().capes.find(c => c.id === id) || get().equippedCape;
      get().addToast('success', 'Cape Equipped', `Equipped "${cape?.name || 'Cape'}" — Active in Multiplayer!`);
    } else if (res?.error) {
      get().addToast('error', 'Equip Failed', res.error);
    }
  },
  unequipCape: async () => {
    const api = getAPI();
    const res = await api.capes.unequip?.();
    if (res?.success) {
      await get().loadCapes();
      get().addToast('info', 'Cape Unequipped', 'Your cape has been unequipped.');
    }
  },
  uploadCustomCape: async () => {
    const api = getAPI();
    const res = await api.capes.uploadCustom();
    if (res?.success && res.cape) {
      await get().loadCapes();
      get().addToast('success', 'Custom Cape Uploaded', `Successfully equipped "${res.cape.name}"!`);
    } else if (res?.error) {
      get().addToast('error', 'Upload Failed', res.error);
    }
  },
  deleteCustomCape: async (id) => {
    const api = getAPI();
    const res = await api.capes.deleteCustom?.(id);
    if (res?.success) {
      await get().loadCapes();
      get().addToast('info', 'Custom Cape Removed', 'Custom cape removed from your collection.');
    }
  },
  loadCapeSettings: async () => {
    try {
      const api = getAPI();
      const s = await api.capes.getSettings?.();
      if (s) set({ capeSettings: s });
    } catch {}
  },
  updateCapeSettings: async (partial) => {
    const next = { ...get().capeSettings, ...partial };
    set({ capeSettings: next });
    try {
      const api = getAPI();
      const res = await api.capes.updateSettings?.(next);
      if (res?.settings) set({ capeSettings: res.settings });
      get().addToast('success', 'Cape Preferences Saved', 'Cosmetic settings synced.');
    } catch {}
  },

  // Store & V-Coins & Inventory
  wallet: null,
  vCoins: 9500,
  inventory: [],
  equippedPet: null,
  activeTopUpModal: null,
  setActiveTopUpModal: (pack) => set({ activeTopUpModal: pack }),
  loadWallet: async () => {
    const api = getAPI();
    const wallet = await api.store.getWallet();
    set({ wallet, vCoins: wallet?.balance ?? 0 });
    await get().loadInventory();
  },
  loadInventory: async () => {
    try {
      const api = getAPI();
      const inv = (await api.store.getInventory?.()) || [];
      const activePet = inv.find((i: any) => (i.category === 'pets' || i.itemType === 'pet') && i.isEquipped) || null;
      set({ inventory: inv, equippedPet: activePet });
    } catch {}
  },
  equipStoreItem: async (item) => {
    const api = getAPI();
    const res = await api.store.equipItem?.({ itemId: item.id });
    if (res?.success) {
      await get().loadInventory();
      get().addToast('success', 'Equipped!', `"${item.name}" is now active on your profile!`);
    } else if (res?.error) {
      get().addToast('error', 'Equip Failed', res.error);
    }
  },
  unequipStoreItem: async (item) => {
    const api = getAPI();
    const res = await api.store.unequipItem?.({ itemId: item.id });
    if (res?.success) {
      await get().loadInventory();
      get().addToast('info', 'Unequipped', `"${item.name}" has been unequipped.`);
    }
  },
  confirmTopUp: async (orderId, pack) => {
    const api = getAPI();
    const res = await api.store.confirmPayment({ orderId, pack });
    if (res.success) {
      await get().loadWallet();
      set({ activeTopUpModal: null });
      get().addToast('success', 'Payment Successful', `Added ${res.added.toLocaleString()} V-Coins to your wallet!`);
    }
  },
  buyStoreItem: async (item) => {
    const api = getAPI();
    const res = await api.store.purchaseItem(item);
    if (res.success) {
      await get().loadWallet();
      await get().loadCapes();
      get().addToast('success', 'Item Unlocked', `Purchased "${item.name}"! Ready to equip in Store & Cosmetics.`);
      return true;
    } else {
      get().addToast('error', 'Purchase Failed', res.error || 'Insufficient V-Coins');
      return false;
    }
  },

  // Servers
  servers: [],
  loadServers: async () => {
    const api = getAPI();
    const servers = await api.servers.getAll();
    set({ servers });
    // Trigger ping for each
    for (const s of servers) {
      get().refreshServerPing(s.id);
    }
  },
  addServer: async (server) => {
    const api = getAPI();
    const res = await api.servers.add(server);
    if (res.success) {
      await get().loadServers();
      get().addToast('success', 'Server Added', `Added server "${server.name}"`);
    }
  },
  editServer: async (server) => {
    const api = getAPI();
    await api.servers.edit?.(server);
    await get().loadServers();
    get().addToast('success', 'Server Updated', `Updated "${server.name}"`);
  },
  deleteServer: async (id) => {
    const api = getAPI();
    await api.servers.delete(id);
    await get().loadServers();
    get().addToast('info', 'Server Removed', 'Server entry was deleted.');
  },
  toggleFavoriteServer: async (id) => {
    const api = getAPI();
    await api.servers.toggleFavorite?.(id);
    set(state => ({
      servers: state.servers.map(s => s.id === id ? { ...s, isFavorite: !s.isFavorite } : s)
    }));
  },
  copyServerIp: async (ip) => {
    const api = getAPI();
    await api.servers.copyIp?.(ip);
    get().addToast('success', 'IP Copied', `${ip} copied to clipboard!`);
  },
  refreshServerPing: async (id) => {
    const server = get().servers.find(s => s.id === id);
    if (!server) return;
    const api = getAPI();
    const pingRes = await api.servers.ping({ ip: server.ip, port: server.port });
    set(state => ({
      servers: state.servers.map(s => s.id === id ? { ...s, ...pingRes } : s)
    }));
  },

  // Screenshots
  screenshots: [],
  loadScreenshots: async () => {
    const api = getAPI();
    const screenshots = await api.screenshots.getAll();
    set({ screenshots });
  },
  copyScreenshot: async (path) => {
    const api = getAPI();
    await api.screenshots.copy(path);
    get().addToast('success', 'Copied to Clipboard', 'Screenshot image is ready to paste.');
  },
  deleteScreenshot: async (path) => {
    const api = getAPI();
    await api.screenshots.delete(path);
    await get().loadScreenshots();
    get().addToast('info', 'Screenshot Deleted', 'File removed.');
  },
  openScreenshotsFolder: async () => {
    const api = getAPI();
    await api.screenshots.openFolder();
  },

  // Settings
  settings: null,
  systemInfo: null,
  loadSettings: async () => {
    const api = getAPI();
    const settings = await api.settings.getAll();
    const systemInfo = await api.settings.getSystemInfo();
    set({ settings, systemInfo });
  },
  updateSettings: async (newSettings) => {
    const api = getAPI();
    const res = await api.settings.update(newSettings);
    if (res.success) {
      set({ settings: res.settings });
      get().addToast('success', 'Settings Saved', 'Launcher preferences updated.');
    }
  },
  browseJava: async () => {
    const api = getAPI();
    const res = await api.settings.browseJava();
    if (res.success && res.path) {
      await get().updateSettings({ javaPath: res.path });
      get().addToast('success', 'Java Runtime Selected', res.path);
    }
  },
  browseGameDir: async () => {
    const api = getAPI();
    const res = await api.settings.browseGameDir?.();
    if (res?.success && res.path) {
      await get().updateSettings({ gameDirectory: res.path });
      get().addToast('success', 'Game Directory Selected', res.path);
    }
  },
  resetLauncherData: async () => {
    const api = getAPI();
    await api.settings.resetData();
    await get().loadSettings();
    await get().loadProfiles();
    get().addToast('info', 'Reset Complete', 'Launcher cache and configurations reset to defaults.');
  },

  // Toasts
  toasts: [],
  addToast: (type, title, message) => {
    const id = 'toast-' + Date.now() + Math.random();
    set(state => ({ toasts: [...state.toasts, { id, type, title, message }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4000);
  },
  removeToast: (id) => {
    set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
  },

  accountModalOpen: false,
  setAccountModalOpen: (open) => set({ accountModalOpen: open }),
  patchNotesModalOpen: false,
  setPatchNotesModalOpen: (open) => set({ patchNotesModalOpen: open }),
}));
