const fs = require('fs');
let code = fs.readFileSync('src/types/launcher.ts', 'utf8');

const oldProfile = `export interface Profile {
  id: string;
  name: string;
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge';
  ram: number;
  gameDir?: string;
  icon?: string;
  isDefault?: boolean;
  lastPlayed?: string;
}`;

const newProfile = `export interface Profile {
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
}`;

if (code.includes(oldProfile)) {
  code = code.replace(oldProfile, newProfile);
  fs.writeFileSync('src/types/launcher.ts', code, 'utf8');
  console.log('Successfully updated src/types/launcher.ts');
} else {
  console.log('Profile already updated or not found');
}
