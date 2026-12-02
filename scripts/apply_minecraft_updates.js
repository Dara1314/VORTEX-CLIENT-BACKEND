const fs = require('fs');

let code = fs.readFileSync('electron/minecraft.ts', 'utf8');

// 1. Update LaunchOptions interface to support loader, profileId, gameDir, safeMode
const oldLaunchOptions = `export interface LaunchOptions {
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge';
  ram: number; // in GB
  javaPath?: string;
  jvmArguments?: string;
  account: {
    username: string;
    uuid: string;
    token?: string;
    type: 'microsoft' | 'offline';
  };
  server?: {
    ip: string;
    port?: number;
  };
  resolution?: {
    width: number;
    height: number;
    fullscreen: boolean;
  };
  equippedCapeUrl?: string;
}`;

const newLaunchOptions = `export interface LaunchOptions {
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt';
  loaderVersion?: string;
  ram: number; // in GB
  javaPath?: string;
  jvmArguments?: string;
  gameDir?: string;
  profileId?: string;
  safeMode?: boolean;
  account: {
    username: string;
    uuid: string;
    token?: string;
    type: 'microsoft' | 'offline';
  };
  server?: {
    ip: string;
    port?: number;
  };
  resolution?: {
    width: number;
    height: number;
    fullscreen: boolean;
  };
  equippedCapeUrl?: string;
}`;

if (code.includes(oldLaunchOptions)) {
  code = code.replace(oldLaunchOptions, newLaunchOptions);
}

// 2. Add installFabricLoader and getInstalledVersions helper methods to VortexMinecraftEngine
const helperMethods = `  getInstalledVersions(): string[] {
    const vDir = path.join(this.getGameDir(), 'versions');
    if (!fs.existsSync(vDir)) return [];
    try {
      return fs.readdirSync(vDir).filter(f => {
        const jar = path.join(vDir, f, \`\${f}.jar\`);
        return fs.existsSync(jar) && this.isValidClientJar(jar);
      });
    } catch {
      return [];
    }
  }

  async installFabricLoader(
    versionId: string,
    onProgress: (step: string, percent: number, details?: string) => void,
    onLog: (log: string) => void
  ): Promise<boolean> {
    try {
      onProgress('Querying Fabric Loader versions...', 30, \`Minecraft \${versionId}\`);
      onLog(\`[VORTEX] Fetching Fabric Loader metadata for Minecraft \${versionId}...\`);
      const metaUrl = \`https://meta.fabricmc.net/v2/versions/loader/\${versionId}\`;
      const metaRes = await new Promise<any>((resolve) => {
        https.get(metaUrl, { headers: { 'User-Agent': 'VortexClient/1.0.0' } }, (res) => {
          let body = '';
          res.on('data', chunk => body += chunk);
          res.on('end', () => {
            try { resolve(JSON.parse(body)); } catch { resolve([]); }
          });
        }).on('error', () => resolve([]));
      });

      if (!metaRes || !metaRes.length) {
        onLog(\`[VORTEX] No Fabric loader found for Minecraft \${versionId}\`);
        return false;
      }

      const loaderVer = metaRes[0].loader.version;
      const profileUrl = \`https://meta.fabricmc.net/v2/versions/loader/\${versionId}/\${loaderVer}/profile/json\`;
      const targetDir = path.join(this.getGameDir(), 'versions', \`fabric-loader-\${loaderVer}-\${versionId}\`);
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

      const profileJsonPath = path.join(targetDir, \`fabric-loader-\${loaderVer}-\${versionId}.json\`);
      await this.downloadFile(profileUrl, profileJsonPath, () => {});

      onLog(\`[VORTEX] Fabric loader \${loaderVer} profile generated for Minecraft \${versionId}.\`);
      return true;
    } catch (e: any) {
      onLog(\`[VORTEX] Fabric loader notice: \${e.message}\`);
      return false;
    }
  }
`;

if (!code.includes('installFabricLoader')) {
  code = code.replace('  constructor() {', helperMethods + '\n  constructor() {');
}

// 3. Update launch method to use per-profile directory and handle safeMode
const oldCosmeticsSync = `      // 4. Sync Cosmetics Config
      sendProgress('Injecting Vortex Cosmetics & Mod...', 70, 'Syncing equipped cape');
      const configPath = path.join(this.getConfigDir(), 'vortex-cosmetics.json');
      const cosmeticsConfig = {
        uuid: options.account.uuid,
        username: options.account.username,
        equippedCape: options.equippedCapeUrl || 'https://assets.vortexclient.net/capes/vortex-animated.png',
        cosmetics: ['vortex_cape', 'wings_nebula'],
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(configPath, JSON.stringify(cosmeticsConfig, null, 2));
      sendLog('[VORTEX] Synced cosmetics configuration: ' + configPath);

      // Ensure mod jar in mods folder
      const sourceMod = path.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar');
      const targetMod = path.join(this.getModsDir(), 'vortex-client-1.21.4.jar');
      if (fs.existsSync(sourceMod)) {
        try { fs.copyFileSync(sourceMod, targetMod); } catch {}
      }`;

const newCosmeticsSync = `      // Determine profile-specific gameDir & modsDir
      const gameDir = options.gameDir && fs.existsSync(options.gameDir) ? options.gameDir : this.getGameDir();
      const modsDir = path.join(gameDir, 'mods');
      if (!fs.existsSync(modsDir)) fs.mkdirSync(modsDir, { recursive: true });
      const confDir = path.join(gameDir, 'config');
      if (!fs.existsSync(confDir)) fs.mkdirSync(confDir, { recursive: true });

      // 4. Sync Cosmetics Config & Required Vortex Core Mod
      sendProgress('Injecting Vortex Cosmetics & Mod...', 70, 'Syncing equipped cape');
      const configPath = path.join(confDir, 'vortex-cosmetics.json');
      const cosmeticsConfig = {
        uuid: options.account.uuid,
        username: options.account.username,
        equippedCape: options.equippedCapeUrl || 'https://assets.vortexclient.net/capes/vortex-animated.png',
        cosmetics: ['vortex_cape', 'wings_nebula'],
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(configPath, JSON.stringify(cosmeticsConfig, null, 2));
      sendLog('[VORTEX] Synced cosmetics configuration: ' + configPath);

      // Ensure protected Vortex Core Mod is always present in profile
      const sourceMod = path.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar');
      const targetMod = path.join(modsDir, 'vortex-client-1.21.4.jar');
      if (fs.existsSync(sourceMod) && !fs.existsSync(targetMod)) {
        try { fs.copyFileSync(sourceMod, targetMod); } catch {}
      }

      // Safe mode handling: temporarily disable non-vortex mods if safeMode is requested
      if (options.safeMode) {
        sendLog('[VORTEX SAFE MODE] Launching without third-party mods...');
        for (const f of fs.readdirSync(modsDir)) {
          if (f.endsWith('.jar') && !f.includes('vortex-client')) {
            try { fs.renameSync(path.join(modsDir, f), path.join(modsDir, f + '.disabled')); } catch {}
          }
        }
      }`;

if (code.includes(oldCosmeticsSync)) {
  code = code.replace(oldCosmeticsSync, newCosmeticsSync);
}

// 4. Ensure const gameDir = this.getGameDir(); inside launch is replaced with our profile-specific gameDir
code = code.replace('const gameDir = this.getGameDir();\n\n      // 6. Try Launching via minecraft-launcher-core', '// 6. Try Launching via minecraft-launcher-core');

fs.writeFileSync('electron/minecraft.ts', code, 'utf8');
console.log('Successfully updated electron/minecraft.ts');
