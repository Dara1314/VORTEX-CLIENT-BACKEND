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
}

export interface Profile {
  id: string;
  name: string;
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge';
  ram: number;
  gameDir?: string;
  icon?: string;
  isDefault?: boolean;
  lastPlayed?: string;
}

export interface ModItem {
  filename: string;
  name: string;
  isEnabled: boolean;
  sizeMb: string;
  path: string;
  isCore?: boolean;
  category: string;
}

export interface CapeItem {
  id: string;
  name: string;
  textureUrl: string;
  previewUrl: string;
  isEquipped: boolean;
  type: string;
  rarity: string;
  filePath?: string;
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
