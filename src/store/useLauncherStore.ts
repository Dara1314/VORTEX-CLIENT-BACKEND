import { create } from 'zustand';
import { getAPI } from '../services/api';
import {
  Account,
  Profile,
  ModItem,
  CapeItem,
  Wallet,
  ServerItem,
  ScreenshotItem,
  LauncherSettings,
  LaunchProgress,
  ToastNotification,
} from '../types/launcher';

interface LauncherState {
  // Navigation
  activeTab: 'home' | 'versions' | 'mods' | 'cosmetics' | 'servers' | 'screenshots' | 'store' | 'settings' | 'title-screen';
  setActiveTab: (tab: 'home' | 'versions' | 'mods' | 'cosmetics' | 'servers' | 'screenshots' | 'store' | 'settings' | 'title-screen') => void;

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
  loadProfiles: () => Promise<void>;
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

  // Mods
  mods: ModItem[];
  loadMods: () => Promise<void>;
  toggleMod: (filename: string) => Promise<void>;
  importMod: () => Promise<void>;
  deleteMod: (filename: string) => Promise<void>;
  openModsFolder: () => Promise<void>;

  // Capes & Cosmetics
  capes: CapeItem[];
  equippedCape: CapeItem | null;
  loadCapes: () => Promise<void>;
  equipCape: (id: string) => Promise<void>;
  uploadCustomCape: () => Promise<void>;

  // Store & V-Coins
  wallet: Wallet | null;
  vCoins: number;
  activeTopUpModal: any | null;
  setActiveTopUpModal: (pack: any | null) => void;
  loadWallet: () => Promise<void>;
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
  activeTab: 'cosmetics', // default or as shown in screenshot
  setActiveTab: (tab) => set({ activeTab: tab }),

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
  loadProfiles: async () => {
    const api = getAPI();
    const profiles = await api.profiles.getAll();
    const selected = profiles.find((p: Profile) => p.isDefault) || profiles[0] || null;
    set({ profiles, selectedProfile: selected });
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
    const { selectedProfile, selectedAccount, settings, equippedCape } = get();
    if (!selectedProfile || !selectedAccount) {
      get().addToast('error', 'Cannot Launch', 'Please select a profile and player account first.');
      return;
    }

    set({ isLaunching: true, launchProgress: { step: 'Initializing launch engine...', percent: 5 } });
    const api = getAPI();

    const options = {
      version: selectedProfile.version,
      loader: selectedProfile.loader,
      ram: selectedProfile.ram || settings?.ram || 4,
      javaPath: settings?.javaPath,
      account: {
        username: selectedAccount.username,
        uuid: selectedAccount.uuid,
        type: selectedAccount.type,
      },
      server: serverOverride,
      equippedCapeUrl: equippedCape?.textureUrl,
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

  // Mods
  mods: [],
  loadMods: async () => {
    const api = getAPI();
    const mods = await api.mods.getInstalled();
    set({ mods });
  },
  toggleMod: async (filename) => {
    const api = getAPI();
    const res = await api.mods.toggle(filename);
    if (res.success) {
      await get().loadMods();
      get().addToast('info', 'Mod Updated', `${filename} is now ${res.isEnabled ? 'Enabled' : 'Disabled'}.`);
    }
  },
  importMod: async () => {
    const api = getAPI();
    const res = await api.mods.importLocal();
    if (res.success && res.imported?.length) {
      await get().loadMods();
      get().addToast('success', 'Mods Imported', `Added ${res.imported.length} mod(s) to game folder.`);
    }
  },
  deleteMod: async (filename) => {
    const api = getAPI();
    const res = await api.mods.delete(filename);
    if (res.success) {
      await get().loadMods();
      get().addToast('info', 'Mod Deleted', `Deleted ${filename}`);
    }
  },
  openModsFolder: async () => {
    const api = getAPI();
    await api.mods.openFolder();
  },

  // Capes & Cosmetics
  capes: [],
  equippedCape: null,
  loadCapes: async () => {
    const api = getAPI();
    const capes = await api.capes.getMyCapes();
    const equipped = capes.find((c: CapeItem) => c.isEquipped) || capes[0] || null;
    set({ capes, equippedCape: equipped });
  },
  equipCape: async (id) => {
    const api = getAPI();
    const res = await api.capes.equip(id);
    if (res.success) {
      await get().loadCapes();
      const cape = get().capes.find(c => c.id === id);
      get().addToast('success', 'Cape Equipped', `Equipped "${cape?.name || 'Cape'}" — Active in Multiplayer!`);
    }
  },
  uploadCustomCape: async () => {
    const api = getAPI();
    const res = await api.capes.uploadCustom();
    if (res.success && res.cape) {
      await get().loadCapes();
      get().addToast('success', 'Custom Cape Uploaded', `Successfully equipped "${res.cape.name}"!`);
    }
  },

  // Store & V-Coins
  wallet: null,
  vCoins: 9500,
  activeTopUpModal: null,
  setActiveTopUpModal: (pack) => set({ activeTopUpModal: pack }),
  loadWallet: async () => {
    const api = getAPI();
    const wallet = await api.store.getWallet();
    set({ wallet, vCoins: wallet?.balance || 9500 });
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
      get().addToast('success', 'Item Unlocked', `Purchased "${item.name}"! It is now available in Cosmetics.`);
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
