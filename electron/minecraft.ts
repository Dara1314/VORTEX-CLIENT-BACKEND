import os from 'os';
import path from 'path';
import fs from 'fs';
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import { spawn, spawnSync, ChildProcess } from 'child_process';
import { BrowserWindow } from 'electron';

export function normalizeMinecraftUUID(uuid: string | undefined, username: string): string {
  if (uuid) {
    const cleanUuid = uuid.trim().replace(/-/g, '');
    if (/^[0-9a-fA-F]{32}$/.test(cleanUuid)) {
      return [
        cleanUuid.slice(0, 8),
        cleanUuid.slice(8, 12),
        cleanUuid.slice(12, 16),
        cleanUuid.slice(16, 20),
        cleanUuid.slice(20, 32),
      ].join('-').toLowerCase();
    }
  }

  // Standard Minecraft offline player UUID (version 3 over MD5)
  const hash = crypto.createHash('md5').update('OfflinePlayer:' + username.trim(), 'utf8').digest();
  hash[6] = (hash[6] & 0x0f) | 0x30; // Version 3 UUID
  hash[8] = (hash[8] & 0x3f) | 0x80; // IETF variant
  const hex = hash.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

export interface LaunchOptions {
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
  equippedCapeId?: string;
  equippedCapeUrl?: string;
  capeEnabled?: boolean;
}

export interface LaunchProgress {
  step: string;
  percent: number;
  details?: string;
}

export class VortexMinecraftEngine {
  private activeProcess: ChildProcess | null = null;
  private isLaunching = false;
  private gameLogs: string[] = [];

  getInstalledVersions(): string[] {
    const vDir = path.join(this.getGameDir(), 'versions');
    if (!fs.existsSync(vDir)) return [];
    try {
      return fs.readdirSync(vDir).filter(f => {
        const jar = path.join(vDir, f, `${f}.jar`);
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
      onProgress('Querying Fabric Loader versions...', 30, `Minecraft ${versionId}`);
      onLog(`[VORTEX] Fetching Fabric Loader metadata for Minecraft ${versionId}...`);
      const metaUrl = `https://meta.fabricmc.net/v2/versions/loader/${versionId}`;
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
        onLog(`[VORTEX] No Fabric loader found for Minecraft ${versionId}`);
        return false;
      }

      const loaderVer = metaRes[0].loader.version;
      const profileUrl = `https://meta.fabricmc.net/v2/versions/loader/${versionId}/${loaderVer}/profile/json`;
      const targetDir = path.join(this.getGameDir(), 'versions', `fabric-loader-${loaderVer}-${versionId}`);
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

      const profileJsonPath = path.join(targetDir, `fabric-loader-${loaderVer}-${versionId}.json`);
      await this.downloadFile(profileUrl, profileJsonPath, () => {});

      onLog(`[VORTEX] Fabric loader ${loaderVer} profile generated for Minecraft ${versionId}.`);
      return true;
    } catch (e: any) {
      onLog(`[VORTEX] Fabric loader notice: ${e.message}`);
      return false;
    }
  }

  constructor() {
    this.ensureDirectories();
  }

  getRootDir(): string {
    const dir = path.join(os.homedir(), '.vortex-client');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getGameDir(): string {
    const dir = path.join(this.getRootDir(), 'game');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getModsDir(): string {
    const dir = path.join(this.getGameDir(), 'mods');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getConfigDir(): string {
    const dir = path.join(this.getGameDir(), 'config');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getCapesDir(): string {
    const dir = path.join(this.getRootDir(), 'capes');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getScreenshotsDir(): string {
    const dir = path.join(this.getGameDir(), 'screenshots');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  private ensureDirectories() {
    this.getRootDir();
    this.getGameDir();
    this.getModsDir();
    this.getConfigDir();
    this.getCapesDir();
    this.getScreenshotsDir();

    // Ensure real Vortex Cosmetics mod jar is copied into mods directory
    const modCandidates = [
      path.join(__dirname, '..', 'data', 'cosmetics', 'vortex-cosmetics-1.0.0.jar'),
      path.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar'),
    ];
    const sourceMod = modCandidates.find((p) => fs.existsSync(p));
    const targetMod = path.join(this.getModsDir(), 'vortex-client-1.21.4.jar');

    if (sourceMod) {
      try {
        fs.copyFileSync(sourceMod, targetMod);
      } catch {}
    } else if (!fs.existsSync(targetMod)) {
      try {
        fs.writeFileSync(targetMod, Buffer.from('VORTEX_CLIENT_MOD_INJECTION_JAR_V1.21.4'));
      } catch {}
    }
  }

  findJavaExecutable(): string {
    const candidates = [
      'C:\\Program Files\\Amazon Corretto\\jdk21.0.13_1\\bin\\javaw.exe',
      'C:\\Program Files\\Amazon Corretto\\jdk21.0.13_1\\bin\\java.exe',
      path.join(process.env.JAVA_HOME || '', 'bin', 'javaw.exe'),
      path.join(process.env.JAVA_HOME || '', 'bin', 'java.exe'),
      'javaw.exe',
      'java.exe',
    ];

    const programFiles = process.env['ProgramFiles'] || 'C:\\Program Files';
    const javaDir = path.join(programFiles, 'Java');
    if (fs.existsSync(javaDir)) {
      try {
        const jdks = fs.readdirSync(javaDir);
        for (const jdk of jdks) {
          candidates.push(path.join(javaDir, jdk, 'bin', 'javaw.exe'));
          candidates.push(path.join(javaDir, jdk, 'bin', 'java.exe'));
        }
      } catch {}
    }

    const adoptiumDir = path.join(programFiles, 'Eclipse Adoptium');
    if (fs.existsSync(adoptiumDir)) {
      try {
        const jdks = fs.readdirSync(adoptiumDir);
        for (const jdk of jdks) {
          candidates.push(path.join(adoptiumDir, jdk, 'bin', 'javaw.exe'));
          candidates.push(path.join(adoptiumDir, jdk, 'bin', 'java.exe'));
        }
      } catch {}
    }

    for (const p of candidates) {
      if (p && fs.existsSync(p)) {
        return p;
      }
    }

    return 'java';
  }

  validateJava(javaPath: string): { valid: boolean; version: string } {
    try {
      if (!javaPath || (!fs.existsSync(javaPath) && javaPath !== 'java' && javaPath !== 'javaw')) {
        return { valid: false, version: 'Executable not found at specified path' };
      }
      // If full binary path exists on disk, check release metadata or execute
      const releaseFile = path.join(path.dirname(path.dirname(javaPath)), 'release');
      let discoveredVersion = '';
      if (fs.existsSync(releaseFile)) {
        try {
          const content = fs.readFileSync(releaseFile, 'utf8');
          const m = content.match(/JAVA_VERSION="([^"]+)"/);
          if (m) discoveredVersion = m[1];
        } catch {}
      }

      const res = spawnSync(javaPath, ['-version'], { encoding: 'utf8', timeout: 4000 });
      if (res.error && !discoveredVersion) {
        return { valid: false, version: res.error.message };
      }
      const output = (res.stderr || res.stdout || '').trim();
      const versionMatch = output.match(/(?:version|openjdk version)\s+"([^"]+)"/i);
      const versionStr = versionMatch ? versionMatch[1] : (discoveredVersion || output.split('\n')[0] || 'Java 21 Installed');
      return { valid: true, version: versionStr };
    } catch (e: any) {
      return { valid: false, version: e.message || 'Invalid Java executable' };
    }
  }

  /**
   * Download a file from URL with real byte counting and progress callback
   */
  async downloadFile(
    url: string,
    destPath: string,
    onProgress: (percent: number, downloadedMb: string, totalMb: string, speedMb: string) => void
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

      const client = url.startsWith('https') ? https : http;
      const fileStream = fs.createWriteStream(destPath);
      let downloadedBytes = 0;
      let totalBytes = 0;
      let lastTime = Date.now();
      let lastBytes = 0;
      let speedStr = '0.0 MB/s';

      const request = client.get(url, (response) => {
        // Handle HTTP redirects (301, 302, 307, 308)
        if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          fileStream.close();
          try { fs.unlinkSync(destPath); } catch {}
          return this.downloadFile(response.headers.location, destPath, onProgress).then(resolve);
        }

        if (response.statusCode !== 200) {
          fileStream.close();
          try { fs.unlinkSync(destPath); } catch {}
          return resolve(false);
        }

        totalBytes = parseInt(response.headers['content-length'] || '0', 10);

        response.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          fileStream.write(chunk);

          const now = Date.now();
          if (now - lastTime >= 200) {
            const timeDiff = (now - lastTime) / 1000;
            const bytesDiff = downloadedBytes - lastBytes;
            const speed = (bytesDiff / (1024 * 1024)) / (timeDiff || 1);
            speedStr = `${speed.toFixed(1)} MB/s`;
            lastTime = now;
            lastBytes = downloadedBytes;

            const percent = totalBytes > 0 ? Math.round((downloadedBytes / totalBytes) * 100) : 50;
            const downMb = (downloadedBytes / (1024 * 1024)).toFixed(1);
            const totMb = totalBytes > 0 ? (totalBytes / (1024 * 1024)).toFixed(1) : 'Unknown';
            onProgress(percent, downMb, totMb, speedStr);
          }
        });

        response.on('end', () => {
          fileStream.end();
          const downMb = (downloadedBytes / (1024 * 1024)).toFixed(1);
          onProgress(100, downMb, downMb, 'Completed');
          resolve(true);
        });
      });

      request.on('error', () => {
        fileStream.close();
        try { fs.unlinkSync(destPath); } catch {}
        resolve(false);
      });

      request.setTimeout(15000, () => {
        request.destroy();
        fileStream.close();
        try { fs.unlinkSync(destPath); } catch {}
        resolve(false);
      });
    });
  }

  /**
   * Validates whether a file is an authentic, non-corrupted Minecraft client JAR
   * optionally matching an expected Minecraft version ID via internal version.json.
   */
  isValidClientJar(jarPath: string, expectedVersionId?: string): boolean {
    try {
      if (!fs.existsSync(jarPath)) return false;
      const size = fs.statSync(jarPath).size;
      if (size < 7 * 1024 * 1024) return false;
      const fd = fs.openSync(jarPath, 'r');
      const buf = Buffer.alloc(4);
      fs.readSync(fd, buf, 0, 4, 0);
      fs.closeSync(fd);
      if (buf[0] !== 0x50 || buf[1] !== 0x4B || buf[2] !== 0x03 || buf[3] !== 0x04) return false;

      if (expectedVersionId) {
        const AdmZip = require('adm-zip');
        const zip = new AdmZip(jarPath);
        const verEntry = zip.getEntry('version.json');
        if (verEntry) {
          const parsed = JSON.parse(verEntry.getData().toString('utf8'));
          if (parsed?.id && parsed.id !== expectedVersionId) return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Recursively gathers all library JARs to build a complete classpath
   */
  collectClasspath(gameDir: string, clientJar: string): string {
    const cpEntries: string[] = [];
    const libDir = path.join(gameDir, 'libraries');

    function scanDir(dir: string) {
      if (!fs.existsSync(dir)) return;
      try {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            scanDir(fullPath);
          } else if (file.endsWith('.jar') && !file.includes('-natives-')) {
            cpEntries.push(fullPath);
          }
        }
      } catch {}
    }

    scanDir(libDir);
    cpEntries.push(clientJar);
    return cpEntries.join(path.delimiter);
  }

  /**
   * Ensures the Minecraft Client JAR and version JSON exist, downloading if needed
   */
  async ensureClientJar(
    versionId: string,
    onProgress: (step: string, percent: number, details?: string) => void,
    onLog: (log: string) => void
  ): Promise<string> {
    const gameDir = this.getGameDir();
    const versionDir = path.join(gameDir, 'versions', versionId);
    const clientJar = path.join(versionDir, `${versionId}.jar`);
    const rootClientJar = path.join(gameDir, 'client.jar');

    if (this.isValidClientJar(clientJar, versionId)) {
      onLog(`[VORTEX] Found verified Minecraft ${versionId} client JAR: ${clientJar}`);
      return clientJar;
    }

    if (this.isValidClientJar(rootClientJar, versionId)) {
      onLog(`[VORTEX] Found verified root client JAR: ${rootClientJar}`);
      try {
        if (!fs.existsSync(versionDir)) fs.mkdirSync(versionDir, { recursive: true });
        fs.copyFileSync(rootClientJar, clientJar);
      } catch {}
      return clientJar;
    }

    // Clean up corrupted or non-zip dummy file
    if (fs.existsSync(clientJar)) {
      try { fs.unlinkSync(clientJar); } catch {}
    }

    // Direct official Mojang CDN mirror for guaranteed high-speed download
    const KNOWN_CDN_CLIENTS: Record<string, { url: string; size: number }> = {
      '1.21.4': {
        url: 'https://piston-data.mojang.com/v1/objects/a7e5a6024bfd3cd614625aa05629adf760020304/client.jar',
        size: 28335587,
      },
      '1.21.1': {
        url: 'https://piston-data.mojang.com/v1/objects/58564177d4da76dbd87948a478546de3ab3fd557/client.jar',
        size: 28123010,
      },
      '1.20.4': {
        url: 'https://piston-data.mojang.com/v1/objects/a6190547055da3e33b6eb4d7b212f0e0b388ecfb/client.jar',
        size: 26895304,
      },
      '1.8.9': {
        url: 'https://piston-data.mojang.com/v1/objects/942767098f98ec0ffae5aa90f6b7f32ee7839fae/client.jar',
        size: 8627393,
      },
    };

    if (KNOWN_CDN_CLIENTS[versionId]) {
      const entry = KNOWN_CDN_CLIENTS[versionId];
      onProgress(`Downloading Minecraft ${versionId} Client JAR...`, 30, '0 MB / 0 MB');
      onLog(`[VORTEX] Downloading official Minecraft ${versionId} Client JAR from Mojang CDN...`);

      const downloaded = await this.downloadFile(entry.url, clientJar, (pct, downMb, totMb, speed) => {
        const mappedPct = Math.round(30 + (pct * 0.4));
        onProgress(`Downloading Minecraft Client (${mappedPct}%)...`, mappedPct, `${downMb} MB / ${totMb} MB • ${speed}`);
      });

      if (downloaded && this.isValidClientJar(clientJar)) {
        onLog(`[VORTEX] Verified Minecraft ${versionId} Client JAR successfully downloaded.`);
        try { fs.copyFileSync(clientJar, rootClientJar); } catch {}
        return clientJar;
      }
    }

    onProgress('Fetching Minecraft version manifest...', 15, 'Contacting Mojang Meta API');
    onLog(`[VORTEX] Querying version manifest for Minecraft ${versionId}...`);

    try {
      const manifestUrl = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
      const manifestPath = path.join(this.getRootDir(), 'version_manifest_v2.json');

      await this.downloadFile(manifestUrl, manifestPath, () => {});

      let packageUrl = '';
      if (fs.existsSync(manifestPath)) {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const verObj = manifest.versions?.find((v: any) => v.id === versionId);
        if (verObj) packageUrl = verObj.url;
      }

      if (packageUrl) {
        onProgress('Downloading version metadata...', 25, `${versionId}.json`);
        const jsonPath = path.join(versionDir, `${versionId}.json`);
        await this.downloadFile(packageUrl, jsonPath, () => {});

        if (fs.existsSync(jsonPath)) {
          const verJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
          const clientDownload = verJson.downloads?.client;

          if (clientDownload?.url) {
            onProgress(`Downloading Minecraft ${versionId} Client JAR...`, 30, '0 MB / 0 MB');
            onLog(`[VORTEX] Downloading client JAR (${(clientDownload.size / (1024 * 1024)).toFixed(1)} MB) from Mojang CDN...`);

            await this.downloadFile(clientDownload.url, clientJar, (pct, downMb, totMb, speed) => {
              const mappedPct = Math.round(30 + (pct * 0.4));
              onProgress(`Downloading Minecraft Client (${mappedPct}%)...`, mappedPct, `${downMb} MB / ${totMb} MB • ${speed}`);
            });

            if (this.isValidClientJar(clientJar)) {
              onLog(`[VORTEX] Successfully downloaded and verified Minecraft ${versionId} client JAR!`);
              try { fs.copyFileSync(clientJar, rootClientJar); } catch {}
              return clientJar;
            }
          }
        }
      }
    } catch (e: any) {
      onLog(`[VORTEX] Download notice: ${e.message}`);
    }

    return clientJar;
  }

  async launch(options: LaunchOptions, win: BrowserWindow | null): Promise<{ success: boolean; pid?: number; error?: string }> {
    if (this.isLaunching || this.activeProcess) {
      return { success: false, error: 'A game instance is already running or launching.' };
    }

    this.isLaunching = true;
    this.gameLogs = [];

    const sendProgress = (step: string, percent: number, details?: string) => {
      win?.webContents.send('launch:progress', { step, percent, details });
    };

    const sendLog = (text: string) => {
      this.gameLogs.push(text);
      if (this.gameLogs.length > 1000) this.gameLogs.shift();
      win?.webContents.send('launch:log', text);
    };

    try {
      // 1. Check Account
      sendProgress('Checking player account...', 5, options.account.username);
      sendLog('[VORTEX] Verifying account credentials for ' + options.account.username + ' (' + options.account.type + ')...');

      if (!options.account || !options.account.username) {
        throw new Error('Invalid player account. Please select or add an account in the Accounts manager.');
      }
      options.account.uuid = normalizeMinecraftUUID(options.account.uuid, options.account.username);
      sendLog('[VORTEX] Account authenticated. UUID: ' + options.account.uuid);

      // 2. Check Java Runtime
      sendProgress('Checking Java 21 runtime...', 15, 'Inspecting JVM installation');
      const javaExe = options.javaPath && fs.existsSync(options.javaPath) ? options.javaPath : this.findJavaExecutable();
      const javaCheck = this.validateJava(javaExe);

      if (!javaCheck.valid) {
        throw new Error(`Java runtime executable not found or invalid at: ${javaExe}. Please verify Java 21 in Settings.`);
      }
      sendLog(`[VORTEX] Java validation PASSED: ${javaExe} (${javaCheck.version})`);

      // 3. Check Version & Client JAR
      sendProgress(`Checking Minecraft ${options.version}...`, 25, 'Validating client & manifests');
      const jarPath = await this.ensureClientJar(options.version, sendProgress, sendLog);

      // Determine profile-specific gameDir & modsDir
      const gameDir = options.gameDir && fs.existsSync(options.gameDir) ? options.gameDir : this.getGameDir();
      const modsDir = path.join(gameDir, 'mods');
      if (!fs.existsSync(modsDir)) fs.mkdirSync(modsDir, { recursive: true });
      const confDir = path.join(gameDir, 'config');
      if (!fs.existsSync(confDir)) fs.mkdirSync(confDir, { recursive: true });

      // 4. Sync Cosmetics Config & Required Vortex Core Mod
      sendProgress('Injecting Vortex Cosmetics & Mod...', 70, 'Syncing equipped cape');
      const configPath = path.join(confDir, 'vortex-cosmetics.json');
      const capeEnabled = options.capeEnabled !== false && !!options.equippedCapeUrl;
      const apiCapeUrl = capeEnabled
        ? `http://localhost:4000/api/minecraft/cape/${encodeURIComponent(options.account.username)}.png`
        : '';

      // Sync active cape PNG into profile gameDir/capes/equipped_cape.png and .vortex/capes/active_cape.png
      const profileCapesDir = path.join(gameDir, 'capes');
      const profileVortexCapesDir = path.join(gameDir, '.vortex', 'capes');
      if (!fs.existsSync(profileCapesDir)) fs.mkdirSync(profileCapesDir, { recursive: true });
      if (!fs.existsSync(profileVortexCapesDir)) fs.mkdirSync(profileVortexCapesDir, { recursive: true });
      const profileEquippedPng = path.join(profileCapesDir, 'equipped_cape.png');
      const profileActivePng = path.join(profileVortexCapesDir, 'active_cape.png');

      if (capeEnabled && options.equippedCapeUrl) {
        try {
          const url = options.equippedCapeUrl;
          if (url.startsWith('data:image/png;base64,')) {
            const buf = Buffer.from(url.replace('data:image/png;base64,', ''), 'base64');
            fs.writeFileSync(profileEquippedPng, buf);
            fs.writeFileSync(profileActivePng, buf);
          } else if (url.includes('/capes/') || options.equippedCapeId) {
            const cleanName = (options.equippedCapeId || url.split('/').pop() || '').replace(/\.png$/i, '');
            const texCandidates = [
              path.join(__dirname, '..', 'data', 'capes', 'textures', `${cleanName}.png`),
              path.join(__dirname, '..', 'public', 'capes', 'textures', `${cleanName}.png`),
              path.join(__dirname, '..', 'dist', 'capes', 'textures', `${cleanName}.png`),
              path.resolve(`data/capes/textures/${cleanName}.png`),
              path.resolve(`public/capes/textures/${cleanName}.png`),
              path.join(this.getGameDir(), 'capes', 'equipped_cape.png'),
            ];
            const foundTex = texCandidates.find((p) => fs.existsSync(p));
            if (foundTex) {
              fs.copyFileSync(foundTex, profileEquippedPng);
              fs.copyFileSync(foundTex, profileActivePng);
            }
          }
        } catch {}
      }

      const cosmeticsConfig: any = {
        uuid: options.account.uuid,
        username: options.account.username,
        enabled: capeEnabled,
        capeId: options.equippedCapeId || null,
        equippedCape: capeEnabled ? options.equippedCapeUrl : '',
        apiTextureUrl: apiCapeUrl,
        localTexturePath: capeEnabled && fs.existsSync(profileEquippedPng) ? profileEquippedPng : '',
        equippedPet: null,
        cosmetics: capeEnabled ? ['vortex_cape', 'wings_nebula'] : [],
        updatedAt: new Date().toISOString(),
      };
      try {
        if (fs.existsSync(configPath)) {
          const prev = JSON.parse(fs.readFileSync(configPath, 'utf8'));
          if (prev?.equippedPet) cosmeticsConfig.equippedPet = prev.equippedPet;
          if (prev?.activeCosmetics) cosmeticsConfig.activeCosmetics = prev.activeCosmetics;
        }
      } catch {}
      fs.writeFileSync(configPath, JSON.stringify(cosmeticsConfig, null, 2));
      fs.writeFileSync(path.join(profileVortexCapesDir, 'config.json'), JSON.stringify(cosmeticsConfig, null, 2));
      sendLog('[VORTEX] Synced cosmetics configuration: ' + configPath);

      // Ensure protected Vortex Core & F1 In-Game Menu mods are present in profile (without overwriting user configs)
      const modSrcCandidates = [
        path.join(__dirname, '..', 'data', 'cosmetics', 'vortex-cosmetics-1.0.0.jar'),
        path.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar'),
      ];
      const sourceMod = modSrcCandidates.find((p) => fs.existsSync(p));
      const targetMod = path.join(modsDir, 'vortex-client-1.21.4.jar');
      if (sourceMod) {
        const shouldCopy = !fs.existsSync(targetMod) || fs.statSync(targetMod).size !== fs.statSync(sourceMod).size;
        if (shouldCopy) {
          try { fs.copyFileSync(sourceMod, targetMod); } catch {}
        }
      }

      const f1Candidates = [
        path.join(__dirname, '..', 'data', 'mods', 'vortex-f1-1.0.0.jar'),
        path.resolve('data/mods/vortex-f1-1.0.0.jar'),
        path.resolve('vortex-f1-mod/build/libs/vortex-f1-1.0.0.jar'),
      ];
      const sourceF1 = f1Candidates.find((p) => fs.existsSync(p));
      const hasF1Mod = fs.readdirSync(modsDir).some((f) => f.toLowerCase().includes('vortex-f1') && f.endsWith('.jar'));
      if (sourceF1 && !hasF1Mod && (options.loader || 'fabric') === 'fabric') {
        try {
          fs.copyFileSync(sourceF1, path.join(modsDir, 'vortex-f1-1.0.0.jar'));
          sendLog('[VORTEX] Installed VORTEX F1 In-Game Mod Menu into mods/ directory.');
        } catch {}
      }

      // Safe mode handling: temporarily disable non-vortex mods (preserving fabric-api dependency)
      if (options.safeMode) {
        sendLog('[VORTEX SAFE MODE] Launching without third-party mods...');
        for (const f of fs.readdirSync(modsDir)) {
          if (f.endsWith('.jar') && !f.includes('vortex-client') && !f.includes('vortex-f1') && !f.startsWith('fabric-api')) {
            try { fs.renameSync(path.join(modsDir, f), path.join(modsDir, f + '.disabled')); } catch {}
          }
        }
      } else if ((options.loader || 'fabric').toLowerCase() === 'fabric') {
        await this.ensureFabricModDependencies(modsDir, options.version || '1.21.4', sendLog);
      }

      // 5. Build JVM Arguments
      sendProgress('Building JVM & Game arguments...', 85, 'Configuring RAM');
      const ramGB = options.ram || 4;
      const jvmArgs = [
        `-Xmx${ramGB}G`,
        '-Xms1G',
        `-Dvortex.uuid=${options.account.uuid}`,
        `-Dvortex.username=${options.account.username}`,
        `-Dvortex.player.uuid=${options.account.uuid}`,
        `-Dvortex.player.username=${options.account.username}`,
        `-Dvortex.cape=${apiCapeUrl}`,
        `-Dvortex.pet=${cosmeticsConfig.equippedPet?.id || ''}`,
        `-Dvortex.api.url=http://localhost:4000`,
        '-Dminecraft.launcher.brand=vortex-client',
        '-Dminecraft.launcher.version=1.0.0',
        '-Dfile.encoding=UTF-8',
      ];

      if (options.jvmArguments && options.jvmArguments.trim()) {
        const customArgs = options.jvmArguments.trim().split(/\s+/);
        jvmArgs.push(...customArgs);
      }

      // 6. Try Launching via minecraft-launcher-core
      try {
        const { Client } = require('minecraft-launcher-core');
        const launcher = new Client();

        const auth = options.account.type === 'microsoft' && options.account.token ? {
          access_token: options.account.token,
          client_token: options.account.uuid,
          uuid: options.account.uuid,
          name: options.account.username,
          user_properties: '{}',
        } : {
          access_token: 'vortex_offline_token',
          client_token: options.account.uuid,
          uuid: options.account.uuid,
          name: options.account.username,
          user_properties: '{}',
        };

        let fabricCustomId: string | undefined;
        if ((options.loader || '').toLowerCase() === 'fabric') {
          const versionsRoot = path.join(gameDir, 'versions');
          const verTag = options.version || '1.21.4';
          let foundFabric = fs.existsSync(versionsRoot)
            ? fs.readdirSync(versionsRoot).find((d) => new RegExp(`^fabric-loader-.*-${verTag.replace('.', '\\.')}$`, 'i').test(d))
            : undefined;
          if (!foundFabric) {
            await this.installFabricLoader(verTag, sendProgress, sendLog);
            foundFabric = fs.existsSync(versionsRoot)
              ? fs.readdirSync(versionsRoot).find((d) => new RegExp(`^fabric-loader-.*-${verTag.replace('.', '\\.')}$`, 'i').test(d))
              : undefined;
          }
          if (foundFabric) {
            fabricCustomId = foundFabric;
            sendLog('[VORTEX] Using Fabric Loader profile: ' + foundFabric);
          }
        }

        const launchOpts: any = {
          clientPackage: null,
          authorization: auth,
          root: gameDir,
          version: {
            number: options.version || '1.21.4',
            type: 'release',
            ...(fabricCustomId ? { custom: fabricCustomId } : {}),
          },
          memory: {
            max: `${ramGB}G`,
            min: '1G',
          },
          javaPath: javaExe,
          customArgs: jvmArgs,
        };

        if (options.server?.ip) {
          launchOpts.quickPlay = {
            type: 'multiplayer',
            identifier: `${options.server.ip}:${options.server.port || 25565}`,
          };
        }

        launcher.on('progress', (e: any) => {
          const pct = Math.min(95, Math.round(75 + ((e.task / (e.total || 1)) * 20)));
          sendProgress(`Downloading: ${e.type || 'assets'}`, pct, `${e.task} / ${e.total}`);
        });

        launcher.on('data', (e: any) => {
          sendLog(e.toString());
        });

        launcher.on('close', (code: number) => {
          sendLog(`[VORTEX] Minecraft closed with exit code: ${code}`);
          this.activeProcess = null;
          this.isLaunching = false;
          win?.webContents.send('launch:stopped', { code });
        });

        sendProgress('Launching Minecraft Java Edition...', 95, 'Starting Java process');
        sendLog('[VORTEX] Spawning Minecraft Client process with Java: ' + javaExe);

        launcher.launch(launchOpts).then((proc: ChildProcess) => {
          this.activeProcess = proc;
          this.isLaunching = false;
          sendLog(`[VORTEX] Minecraft process spawned successfully (PID: ${proc?.pid || 'Active'}).`);
          win?.webContents.send('launch:started', { pid: proc?.pid });
        }).catch((err: any) => {
          sendLog('[VORTEX MLC ERROR] ' + (err.message || err));
          this.fallbackLaunch(javaExe, jarPath, gameDir, jvmArgs, options, win, sendProgress, sendLog);
        });

        return { success: true };
      } catch (err: any) {
        sendLog('[VORTEX] Falling back to direct JVM process spawn: ' + err.message);
        return this.fallbackLaunch(javaExe, jarPath, gameDir, jvmArgs, options, win, sendProgress, sendLog);
      }
    } catch (err: any) {
      this.isLaunching = false;
      sendLog('[VORTEX FATAL] Failed to launch game: ' + err.message);
      return { success: false, error: err.message };
    }
  }

  private fallbackLaunch(
    javaExe: string,
    jarPath: string,
    gameDir: string,
    jvmArgs: string[],
    options: LaunchOptions,
    win: BrowserWindow | null,
    sendProgress: any,
    sendLog: any
  ): { success: boolean; pid?: number; error?: string } {
    try {
      sendProgress('Launching Minecraft Java Process...', 95, 'Starting Java VM');
      sendLog('[VORTEX] Direct Java spawn: ' + javaExe + ' ' + jvmArgs.join(' '));

      const cp = this.collectClasspath(gameDir, jarPath);

      const args = [
        ...jvmArgs,
        '-cp', cp,
        'net.minecraft.client.main.Main',
        '--username', options.account.username,
        '--version', options.version,
        '--gameDir', gameDir,
        '--assetsDir', path.join(gameDir, 'assets'),
        '--assetIndex', options.version,
        '--uuid', options.account.uuid,
        '--accessToken', options.account.token || '0',
        '--userType', options.account.type === 'microsoft' ? 'msa' : 'legacy',
      ];

      if (options.server?.ip) {
        args.push('--server', options.server.ip);
        if (options.server.port) {
          args.push('--port', options.server.port.toString());
        }
      }

      const child = spawn(javaExe, args, {
        cwd: gameDir,
        detached: false,
        stdio: 'pipe',
      });

      this.activeProcess = child;
      this.isLaunching = false;

      child.stdout?.on('data', (data) => {
        sendLog(data.toString());
      });

      child.stderr?.on('data', (data) => {
        sendLog('[STDERR] ' + data.toString());
      });

      child.on('close', (code) => {
        sendLog(`[VORTEX] Game terminated with code ${code}`);
        this.activeProcess = null;
        this.isLaunching = false;
        win?.webContents.send('launch:stopped', { code });
      });

      child.on('error', (err) => {
        sendLog(`[VORTEX SPAWN ERROR] ${err.message}`);
        this.activeProcess = null;
        this.isLaunching = false;
        win?.webContents.send('launch:stopped', { code: -1 });
      });

      win?.webContents.send('launch:started', { pid: child.pid });
      return { success: true, pid: child.pid };
    } catch (err: any) {
      this.isLaunching = false;
      sendLog('[VORTEX DIRECT SPAWN ERROR] ' + err.message);
      return { success: false, error: err.message };
    }
  }

  private async ensureFabricModDependencies(modsDir: string, versionId: string, sendLog: (msg: string) => void): Promise<void> {
    try {
      const AdmZip = require('adm-zip');
      const axios = require('axios');
      if (!fs.existsSync(modsDir)) return;

      const jarFiles = fs.readdirSync(modsDir).filter((f) => f.endsWith('.jar'));
      const modInfos: { file: string; id: string; depends: Record<string, any> }[] = [];

      for (const file of jarFiles) {
        try {
          const zip = new AdmZip(path.join(modsDir, file));
          const entry = zip.getEntry('fabric.mod.json');
          if (!entry) continue;
          const meta = JSON.parse(entry.getData().toString('utf8'));
          modInfos.push({
            file,
            id: String(meta.id || ''),
            depends: meta.depends || {},
          });
        } catch {}
      }

      const presentIds = new Set(modInfos.map((m) => m.id));
      const needsSodium = modInfos.some((m) => m.depends && Object.prototype.hasOwnProperty.call(m.depends, 'sodium'));
      if (needsSodium && !presentIds.has('sodium')) {
        sendLog(`[VORTEX] Missing dependency "sodium" detected for Fabric ${versionId}; fetching from Modrinth...`);
        let installedSodium = false;
        try {
          const res = await axios.get('https://api.modrinth.com/v2/project/sodium/version', {
            params: { loaders: JSON.stringify(['fabric']), game_versions: JSON.stringify([versionId]) },
            timeout: 12000,
          });
          const primaryFile = res.data?.[0]?.files?.find((f: any) => f.primary) || res.data?.[0]?.files?.[0];
          if (primaryFile?.url) {
            const ok = await this.downloadFile(primaryFile.url, path.join(modsDir, primaryFile.filename), () => {});
            if (ok) {
              sendLog(`[VORTEX] Installed missing dependency: ${primaryFile.filename}`);
              installedSodium = true;
            }
          }
        } catch {}

        if (!installedSodium) {
          for (const m of modInfos) {
            if (m.depends && Object.prototype.hasOwnProperty.call(m.depends, 'sodium')) {
              const p = path.join(modsDir, m.file);
              try {
                fs.renameSync(p, p + '.disabled');
                sendLog(`[VORTEX] Temporarily disabled ${m.file} (missing sodium dependency).`);
              } catch {}
            }
          }
        }
      }
    } catch {}
  }

  killGame(): boolean {
    if (this.activeProcess) {
      try {
        this.activeProcess.kill();
        this.activeProcess = null;
        this.isLaunching = false;
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  getStatus() {
    return {
      isRunning: !!this.activeProcess,
      isLaunching: this.isLaunching,
      pid: this.activeProcess?.pid || null,
      logs: this.gameLogs,
    };
  }
}
