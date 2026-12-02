export interface Account {
  id: string;
  username: string;
  tag: string;
  uuid: string;
  type: 'offline' | 'microsoft';
  skinUrl: string;
  avatarUrl: string;
  isOnline: boolean;
  rank: string;
  isPremium?: boolean;
  ownershipVerified?: boolean;
  authStatus?: 'PREMIUM' | 'NOT_OWNED' | 'EXPIRED' | 'OFFLINE';
  lastVerifiedAt?: string;
}

export interface Profile {
  id: string;
  name: string;
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt';
  loaderVersion?: string;
  ram: number;
  gameDir?: string;
  javaPath?: string;
  jvmArguments?: string;
  safeMode?: boolean;
  icon?: string;
  isDefault?: boolean;
  lastPlayed?: string;
}

export interface VersionInfo {
  id: string;
  type: 'release' | 'snapshot' | 'old_beta' | 'old_alpha';
  url: string;
  time: string;
  releaseTime: string;
  isInstalled: boolean;
  requiredJava: number;
  supportedLoaders: string[];
}

export interface ModConflict {
  modA: string;
  modB?: string;
  severity: 'error' | 'warning';
  reason: string;
}

export interface ModItem {
  filename: string;
  name: string;
  isEnabled: boolean;
  sizeMb: string;
  path: string;
  isCore?: boolean;
  category: string;
  modrinthId?: string;
  iconUrl?: string;
  author?: string;
  summary?: string;
  version?: string;
}

export interface ModrinthMod {
  id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  iconUrl?: string;
  downloads: number;
  follows: number;
  categories: string[];
  versions: string[];
  dateModified?: string;
  isInstalled?: boolean;
  installedFilename?: string;
}

export interface CapeItem {
  id: string;
  name: string;
  description?: string;
  textureUrl: string;
  previewUrl: string;
  isEquipped: boolean;
  type: string;
  rarity: string;
  source?: string;
  filePath?: string;
}

export interface CapeSettings {
  enableCape: boolean;
  showInThirdPerson: boolean;
  showInFirstPerson: boolean;
  capeAnimation: boolean;
  autoRefresh: boolean;
}

export interface WalletTransaction {
  id: string;
  type: 'TOPUP' | 'PURCHASE';
  amount: number;
  desc: string;
  date: string;
  status: string;
}

export interface Wallet {
  balance: number;
  currency: string;
  transactions: WalletTransaction[];
  ownedItems: string[];
}

export interface ServerItem {
  id: string;
  name: string;
  ip: string;
  port?: number;
  isFavorite?: boolean;
  banner?: string;
  online?: boolean;
  latency?: number;
  players?: {
    online: number;
    max: number;
  };
  version?: string;
  motd?: string;
}

export interface ScreenshotItem {
  filename: string;
  path: string;
  sizeMb: string;
  date: string;
  dataUrl: string;
}

export interface LauncherSettings {
  ram: number;
  maxRam: number;
  javaPath: string;
  resolution: {
    width: number;
    height: number;
    fullscreen: boolean;
  };
  closeLauncherOnStart: boolean;
  keepLogsOpen: boolean;
  autoCheckUpdates: boolean;
  startWithWindows?: boolean;
  jvmArguments?: string;
  gameDirectory: string;
}

export interface LaunchProgress {
  step: string;
  percent: number;
  details?: string;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

export type LauncherNavTab =
  | 'home'
  | 'title-screen'
  | 'versions'
  | 'fabric'
  | 'mods'
  | 'resourcepacks'
  | 'shaders'
  | 'modpacks'
  | 'plugins'
  | 'datapacks'
  | 'servers'
  | 'cosmetics'
  | 'screenshots'
  | 'store'
  | 'settings';

export interface ModrinthContentItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  iconUrl?: string;
  downloads: number;
  follows: number;
  categories: string[];
  versions: string[];
  dateModified?: string;
  isInstalled?: boolean;
  installedFilename?: string;
}

export interface InstalledContentFile {
  filename: string;
  name: string;
  isEnabled: boolean;
  sizeMb: string;
  path: string;
  category: string;
  modrinthId?: string;
  iconUrl?: string;
  author?: string;
  version?: string;
}

export interface ModrinthOnlineServer {
  id: string;
  slug: string;
  name: string;
  ip: string;
  port: number;
  summary: string;
  iconUrl?: string;
  playersOnline: number;
  playersMax: number;
  pingMs?: number;
  version?: string;
  categories?: string[];
  verified: boolean;
  isOnline: boolean;
}
