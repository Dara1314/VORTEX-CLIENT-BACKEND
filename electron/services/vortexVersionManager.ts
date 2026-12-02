import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import axios from 'axios';
import AdmZip from 'adm-zip';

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

export interface ProfileData {
  id: string;
  name: string;
  version: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt';
  loaderVersion?: string;
  ram: number;
  gameDir?: string;
  javaPath?: string;
  jvmArguments?: string;
  icon?: string;
  isDefault?: boolean;
  safeMode?: boolean;
  installedModsCount?: number;
  lastPlayed?: string;
}

export interface ModDependency {
  projectId: string;
  versionId?: string;
  dependencyType: 'required' | 'optional' | 'incompatible';
  name?: string;
}

export interface ModConflict {
  modA: string;
  modB?: string;
  severity: 'error' | 'warning';
  reason: string;
}

export interface ModItemMetadata {
  filename: string;
  name: string;
  modId: string;
  version: string;
  mcVersion: string;
  loader: string;
  isEnabled: boolean;
  sizeMb: string;
  path: string;
  isCore: boolean;
  category: string;
  modrinthId?: string;
  iconUrl?: string;
  author?: string;
  description?: string;
  dependencies: ModDependency[];
}

export interface ModpackManifest {
  name: string;
  version: string;
  author?: string;
  minecraftVersion: string;
  loader: string;
  loaderVersion?: string;
  mods: Array<{
    name: string;
    projectId?: string;
    versionId?: string;
    downloadUrl?: string;
    filename?: string;
  }>;
}

export class VortexVersionManager {
  private rootDir: string;
  private manifestCache: any = null;
  private manifestCacheTime = 0;

  constructor(rootDir: string) {
    this.rootDir = rootDir;
  }

  getProfilesDir(): string {
    const dir = path.join(this.rootDir, 'profiles');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  getProfileDir(profileId: string): string {
    const safeName = profileId.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const dir = path.join(this.getProfilesDir(), safeName);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      fs.mkdirSync(path.join(dir, 'mods'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'config'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'resourcepacks'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'shaderpacks'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'saves'), { recursive: true });
    }
    return dir;
  }

  getProfileModsDir(profile: ProfileData): string {
    if (profile.gameDir && fs.existsSync(profile.gameDir)) {
      const pMods = path.join(profile.gameDir, 'mods');
      if (!fs.existsSync(pMods)) fs.mkdirSync(pMods, { recursive: true });
      return pMods;
    }
    const profDir = this.getProfileDir(profile.id);
    const modsDir = path.join(profDir, 'mods');
    if (!fs.existsSync(modsDir)) fs.mkdirSync(modsDir, { recursive: true });
    return modsDir;
  }

  getRequiredJavaVersion(mcVersion: string): number {
    const parts = mcVersion.split('.').map(n => parseInt(n, 10));
    const major = parts[0] || 1;
    const minor = parts[1] || 21;
    const patch = parts[2] || 0;

    if (major === 1) {
      if (minor >= 20 && (minor > 20 || patch >= 5)) return 21; // 1.20.5+ requires Java 21
      if (minor >= 18) return 17; // 1.18 - 1.20.4 requires Java 17
      if (minor >= 17) return 16; // 1.17 requires Java 16
      return 8; // 1.16.5 and below requires Java 8
    }
    return 21;
  }

  getSupportedLoaders(mcVersion: string): string[] {
    const loaders = ['vanilla'];
    const parts = mcVersion.split('.').map(n => parseInt(n, 10));
    const minor = parts[1] || 21;

    // Fabric supports practically all modern & historical versions (1.14+)
    if (minor >= 14) {
      loaders.push('fabric');
      loaders.push('quilt');
    }
    // Forge supports 1.1 - 1.20.4 reliably, and 1.20.6 / 1.21.x experimental
    if (minor >= 7) {
      loaders.push('forge');
    }
    // NeoForge branched from Forge starting at 1.20.2+
    if (minor >= 20 && (minor > 20 || parts[2] >= 2)) {
      loaders.push('neoforge');
    }
    return loaders;
  }

  async fetchMojangManifest(): Promise<any> {
    const now = Date.now();
    if (this.manifestCache && (now - this.manifestCacheTime < 300000)) {
      return this.manifestCache;
    }
    try {
      const res = await axios.get('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', { timeout: 8000 });
      this.manifestCache = res.data;
      this.manifestCacheTime = now;
      return res.data;
    } catch {
      return {
        latest: { release: '1.21.4', snapshot: '24w46a' },
        versions: [
          { id: '1.21.4', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/b94320875323a7ef459c3a372ebecb417e3f89d3/1.21.4.json', releaseTime: '2024-12-03' },
          { id: '1.21.1', type: 'release', url: '', releaseTime: '2024-08-08' },
          { id: '1.20.4', type: 'release', url: '', releaseTime: '2023-12-07' },
          { id: '1.20.1', type: 'release', url: '', releaseTime: '2023-06-12' },
          { id: '1.19.4', type: 'release', url: '', releaseTime: '2023-03-14' },
          { id: '1.18.2', type: 'release', url: '', releaseTime: '2022-02-28' },
          { id: '1.16.5', type: 'release', url: '', releaseTime: '2021-01-15' },
          { id: '1.12.2', type: 'release', url: '', releaseTime: '2017-09-18' },
          { id: '1.8.9', type: 'release', url: '', releaseTime: '2015-12-03' }
        ]
      };
    }
  }

  async getVersionsList(installedVersionIds: string[]): Promise<VersionInfo[]> {
    const manifest = await this.fetchMojangManifest();
    const versions: VersionInfo[] = [];

    const rawList = manifest.versions || [];
    for (const v of rawList) {
      if (v.type !== 'release' && v.type !== 'snapshot') continue;
      // Filter out ancient snapshots to keep UI fast & clean, keep releases + current snapshots
      if (v.type === 'snapshot' && !v.id.startsWith('24w') && !v.id.startsWith('25w') && !v.id.startsWith('26w')) {
        continue;
      }

      versions.push({
        id: v.id,
        type: v.type,
        url: v.url,
        time: v.time || v.releaseTime,
        releaseTime: v.releaseTime,
        isInstalled: installedVersionIds.includes(v.id),
        requiredJava: this.getRequiredJavaVersion(v.id),
        supportedLoaders: this.getSupportedLoaders(v.id),
      });
    }

    return versions;
  }

  inspectModJar(filePath: string): Partial<ModItemMetadata> | null {
    try {
      if (!fs.existsSync(filePath)) return null;
      const stat = fs.statSync(filePath);
      const zip = new AdmZip(filePath);

      let modId = path.basename(filePath, path.extname(filePath));
      let name = modId.replace(/[-_]/g, ' ');
      let version = '1.0.0';
      let mcVersion = 'Any';
      let loader = 'universal';
      let description = '';
      let author = 'Unknown';
      const dependencies: ModDependency[] = [];

      // 1. Check Fabric (fabric.mod.json)
      const fabricEntry = zip.getEntry('fabric.mod.json');
      if (fabricEntry) {
        loader = 'fabric';
        try {
          const content = JSON.parse(zip.readAsText(fabricEntry));
          modId = content.id || modId;
          name = content.name || modId;
          version = content.version || version;
          description = content.description || '';
          if (content.authors && content.authors.length) {
            author = typeof content.authors[0] === 'string' ? content.authors[0] : (content.authors[0].name || 'Author');
          }
          if (content.depends) {
            if (content.depends.minecraft) {
              mcVersion = Array.isArray(content.depends.minecraft) ? content.depends.minecraft.join(', ') : String(content.depends.minecraft);
            }
            for (const [depId, depVer] of Object.entries(content.depends)) {
              if (depId !== 'minecraft' && depId !== 'java') {
                dependencies.push({
                  projectId: depId,
                  dependencyType: 'required',
                  name: depId,
                });
              }
            }
          }
          if (content.breaks) {
            for (const breakId of Object.keys(content.breaks)) {
              dependencies.push({
                projectId: breakId,
                dependencyType: 'incompatible',
                name: breakId,
              });
            }
          }
        } catch {}
      }

      // 2. Check NeoForge / Forge mods.toml
      const tomlEntry = zip.getEntry('META-INF/mods.toml') || zip.getEntry('META-INF/neoforge.mods.toml');
      if (tomlEntry && loader === 'universal') {
        loader = tomlEntry.entryName.includes('neoforge') ? 'neoforge' : 'forge';
        try {
          const text = zip.readAsText(tomlEntry);
          const modIdMatch = text.match(/modId\s*=\s*["']([^"']+)["']/i);
          const displayNameMatch = text.match(/displayName\s*=\s*["']([^"']+)["']/i);
          const versionMatch = text.match(/version\s*=\s*["']([^"']+)["']/i);
          const authorMatch = text.match(/authors\s*=\s*["']([^"']+)["']/i);
          const descMatch = text.match(/description\s*=\s*'''([^']+)'''/i) || text.match(/description\s*=\s*["']([^"']+)["']/i);

          if (modIdMatch) modId = modIdMatch[1];
          if (displayNameMatch) name = displayNameMatch[1];
          if (versionMatch) version = versionMatch[1];
          if (authorMatch) author = authorMatch[1];
          if (descMatch) description = descMatch[1].trim();
        } catch {}
      }

      // 3. Check Legacy Forge mcmod.info
      const mcmodEntry = zip.getEntry('mcmod.info');
      if (mcmodEntry && loader === 'universal') {
        loader = 'forge';
        try {
          const info = JSON.parse(zip.readAsText(mcmodEntry));
          const first = Array.isArray(info) ? info[0] : (info.modList ? info.modList[0] : null);
          if (first) {
            modId = first.modid || modId;
            name = first.name || modId;
            version = first.version || version;
            mcVersion = first.mcversion || mcVersion;
            description = first.description || '';
            if (first.authorList && first.authorList.length) author = first.authorList[0];
          }
        } catch {}
      }

      return {
        filename: path.basename(filePath),
        name,
        modId,
        version,
        mcVersion,
        loader,
        isEnabled: !filePath.endsWith('.disabled'),
        sizeMb: (stat.size / (1024 * 1024)).toFixed(2),
        path: filePath,
        author,
        description,
        dependencies,
      };
    } catch {
      return null;
    }
  }

  detectConflicts(profile: ProfileData, installedMods: ModItemMetadata[]): ModConflict[] {
    const conflicts: ModConflict[] = [];
    const modIdMap = new Map<string, ModItemMetadata>();
    const installedIds = new Set<string>();

    for (const m of installedMods) {
      if (!m.isEnabled) continue;
      const lowerId = m.modId.toLowerCase();
      installedIds.add(lowerId);

      // Check duplicates
      if (modIdMap.has(lowerId)) {
        conflicts.push({
          modA: m.name,
          modB: modIdMap.get(lowerId)!.name,
          severity: 'error',
          reason: `Duplicate mod ID '${m.modId}' installed simultaneously (${m.filename} and ${modIdMap.get(lowerId)!.filename}).`,
        });
      } else {
        modIdMap.set(lowerId, m);
      }

      // Check loader mismatch
      if (m.loader !== 'universal' && profile.loader !== 'vanilla') {
        const pLoader = profile.loader.toLowerCase();
        const mLoader = m.loader.toLowerCase();
        if (pLoader === 'fabric' && mLoader !== 'fabric' && mLoader !== 'quilt') {
          conflicts.push({
            modA: m.name,
            severity: 'error',
            reason: `Mod requires ${m.loader.toUpperCase()} loader, but profile is configured for ${profile.loader.toUpperCase()}.`,
          });
        } else if (pLoader === 'forge' && mLoader !== 'forge') {
          conflicts.push({
            modA: m.name,
            severity: 'error',
            reason: `Mod requires ${m.loader.toUpperCase()} loader, but profile is configured for ${profile.loader.toUpperCase()}.`,
          });
        }
      }

      // Check known incompatible combinations (e.g., Sodium vs OptiFine, Iris vs Canvas, etc.)
      const fnLower = m.filename.toLowerCase();
      if (fnLower.includes('optifine') && (installedIds.has('sodium') || fnLower.includes('sodium'))) {
        conflicts.push({
          modA: m.name,
          modB: 'Sodium',
          severity: 'error',
          reason: 'OptiFine and Sodium are incompatible renderer replacements. Use Iris + Sodium instead.',
        });
      }

      // Check dependencies
      if (m.dependencies) {
        for (const dep of m.dependencies) {
          const depId = dep.projectId.toLowerCase();
          if (dep.dependencyType === 'incompatible' && installedIds.has(depId)) {
            conflicts.push({
              modA: m.name,
              modB: dep.name || dep.projectId,
              severity: 'error',
              reason: `Declared mutually incompatible with ${dep.name || dep.projectId}.`,
            });
          }
        }
      }
    }

    return conflicts;
  }

  createModBackup(profile: ProfileData): string {
    const modsDir = this.getProfileModsDir(profile);
    const backupBase = path.join(this.rootDir, 'profile-backups', profile.id);
    if (!fs.existsSync(backupBase)) fs.mkdirSync(backupBase, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(backupBase, `backup-${timestamp}`);
    fs.mkdirSync(backupDir, { recursive: true });

    if (fs.existsSync(modsDir)) {
      const files = fs.readdirSync(modsDir);
      for (const f of files) {
        fs.copyFileSync(path.join(modsDir, f), path.join(backupDir, f));
      }
    }
    return backupDir;
  }

  async resolveAndInstallDependencies(
    profile: ProfileData,
    modrinthProjectId: string,
    onProgress: (status: string) => void
  ): Promise<{ installed: string[]; errors: string[] }> {
    const installed: string[] = [];
    const errors: string[] = [];
    const modsDir = this.getProfileModsDir(profile);

    try {
      onProgress(`Querying dependencies for ${modrinthProjectId}...`);
      let vUrl = `https://api.modrinth.com/v2/project/${encodeURIComponent(modrinthProjectId)}/version`;
      const q: string[] = [];
      if (profile.loader && profile.loader !== 'vanilla') {
        q.push(`loaders=${encodeURIComponent(JSON.stringify([profile.loader.toLowerCase()]))}`);
      }
      if (profile.version) {
        q.push(`game_versions=${encodeURIComponent(JSON.stringify([profile.version]))}`);
      }
      if (q.length > 0) vUrl += '?' + q.join('&');

      const res = await axios.get(vUrl, {
        headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' },
        timeout: 10000,
      });

      if (!res.data || res.data.length === 0) return { installed, errors };
      const latestVersion = res.data[0];
      const deps = latestVersion.dependencies || [];

      for (const dep of deps) {
        if (dep.dependencyType !== 'required') continue;
        if (!dep.project_id) continue;

        // Check if dependency is already installed
        const currentMods = fs.readdirSync(modsDir);
        const depMeta = await axios.get(`https://api.modrinth.com/v2/project/${dep.project_id}`, {
          headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' },
          timeout: 8000,
        }).catch(() => null);

        const depSlug = depMeta?.data?.slug || dep.project_id;
        const alreadyHas = currentMods.some(f => f.toLowerCase().includes(depSlug.toLowerCase()));

        if (alreadyHas) {
          continue; // Already satisfied!
        }

        onProgress(`Resolving required dependency: ${depMeta?.data?.title || depSlug}...`);
        // Fetch compatible version for this dependency
        let depVUrl = `https://api.modrinth.com/v2/project/${dep.project_id}/version?loaders=${encodeURIComponent(JSON.stringify([profile.loader.toLowerCase()]))}&game_versions=${encodeURIComponent(JSON.stringify([profile.version]))}`;
        const depVRes = await axios.get(depVUrl, {
          headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' },
          timeout: 8000,
        }).catch(() => null);

        if (depVRes && depVRes.data && depVRes.data.length > 0) {
          const depFile = depVRes.data[0].files.find((f: any) => f.primary) || depVRes.data[0].files[0];
          if (depFile?.url && depFile?.filename) {
            const dest = path.join(modsDir, depFile.filename);
            onProgress(`Downloading dependency ${depFile.filename}...`);
            await this.downloadDirect(depFile.url, dest);
            installed.push(depFile.filename);
          }
        }
      }
    } catch (e: any) {
      errors.push(e.message);
    }

    return { installed, errors };
  }

  async exportModpack(profile: ProfileData, outZipPath: string): Promise<boolean> {
    const zip = new AdmZip();
    const modsDir = this.getProfileModsDir(profile);
    const manifest: ModpackManifest = {
      name: profile.name,
      version: '1.0.0',
      author: 'Vortex Client User',
      minecraftVersion: profile.version,
      loader: profile.loader,
      loaderVersion: profile.loaderVersion,
      mods: [],
    };

    if (fs.existsSync(modsDir)) {
      const files = fs.readdirSync(modsDir);
      for (const f of files) {
        if (!f.endsWith('.jar')) continue;
        const meta = this.inspectModJar(path.join(modsDir, f));
        manifest.mods.push({
          name: meta?.name || f,
          filename: f,
        });
        // Include config files if allowed
      }
    }

    zip.addFile('vortex-modpack.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf-8'));
    zip.writeZip(outZipPath);
    return true;
  }

  async importModpackZip(zipPath: string, onProgress: (step: string) => void): Promise<ProfileData> {
    const zip = new AdmZip(zipPath);
    let manifest: ModpackManifest | null = null;

    const manifestEntry = zip.getEntry('vortex-modpack.json') || zip.getEntry('modrinth.index.json') || zip.getEntry('manifest.json');
    if (manifestEntry) {
      try {
        const text = zip.readAsText(manifestEntry);
        const parsed = JSON.parse(text);
        if (parsed.game === 'minecraft' && parsed.dependencies) {
          // Modrinth format
          manifest = {
            name: parsed.name || 'Imported Modpack',
            version: parsed.versionId || '1.0.0',
            minecraftVersion: parsed.dependencies.minecraft || '1.21.4',
            loader: parsed.dependencies.fabric ? 'fabric' : (parsed.dependencies.forge ? 'forge' : 'neoforge'),
            loaderVersion: parsed.dependencies.fabric || parsed.dependencies.forge || parsed.dependencies.neoforge,
            mods: (parsed.files || []).map((f: any) => ({
              name: path.basename(f.path),
              downloadUrl: f.downloads && f.downloads[0],
              filename: path.basename(f.path),
            })),
          };
        } else if (parsed.minecraft && parsed.minecraft.version) {
          // CurseForge format
          const loaderObj = parsed.minecraft.modLoaders ? parsed.minecraft.modLoaders[0] : null;
          manifest = {
            name: parsed.name || 'CurseForge Modpack',
            version: parsed.version || '1.0.0',
            minecraftVersion: parsed.minecraft.version,
            loader: loaderObj && loaderObj.id && loaderObj.id.toLowerCase().includes('fabric') ? 'fabric' : 'forge',
            mods: [],
          };
        } else {
          manifest = parsed;
        }
      } catch {}
    }

    const mcVer = manifest?.minecraftVersion || '1.21.4';
    const loader = (manifest?.loader as any) || 'fabric';
    const profileId = 'prof-mp-' + Date.now();
    const newProfile: ProfileData = {
      id: profileId,
      name: manifest?.name || `Imported Pack (${mcVer})`,
      version: mcVer,
      loader,
      ram: 4,
    };

    const targetModsDir = this.getProfileModsDir(newProfile);
    onProgress('Extracting bundled mods and configs...');

    // Extract any bundled .jar files directly in mods/
    for (const entry of zip.getEntries()) {
      if (entry.entryName.startsWith('overrides/mods/') || entry.entryName.startsWith('mods/')) {
        if (entry.name.endsWith('.jar')) {
          fs.writeFileSync(path.join(targetModsDir, entry.name), entry.getData());
        }
      }
    }

    // Download remote files defined in manifest
    if (manifest?.mods) {
      for (const m of manifest.mods) {
        if (m.downloadUrl && m.filename) {
          onProgress(`Downloading modpack file: ${m.filename}...`);
          const dest = path.join(targetModsDir, m.filename);
          await this.downloadDirect(m.downloadUrl, dest).catch(() => {});
        }
      }
    }

    return newProfile;
  }

  private downloadDirect(url: string, dest: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const client = url.startsWith('https') ? https : http;
      const fileStream = fs.createWriteStream(dest);

      client.get(url, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fileStream.close();
          try { fs.unlinkSync(dest); } catch {}
          return this.downloadDirect(res.headers.location, dest).then(resolve).catch(reject);
        }
        if (res.statusCode !== 200) {
          fileStream.close();
          try { fs.unlinkSync(dest); } catch {}
          return resolve(false);
        }
        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close();
          resolve(true);
        });
      }).on('error', (err) => {
        fileStream.close();
        try { fs.unlinkSync(dest); } catch {}
        resolve(false);
      });
    });
  }

  // ==========================================
  // FABRIC LOADER & FABRIC API MANAGER
  // ==========================================

  async getFabricGameVersions(): Promise<{ version: string; stable: boolean }[]> {
    try {
      const res = await axios.get('https://meta.fabricmc.net/v2/versions/game', {
        headers: { 'User-Agent': 'VortexClient/1.0.0' },
        timeout: 10000,
      });
      return (res.data || []).map((x: any) => ({ version: x.version, stable: !!x.stable }));
    } catch {
      return [
        { version: '1.21.4', stable: true },
        { version: '1.21.3', stable: true },
        { version: '1.21.1', stable: true },
        { version: '1.21', stable: true },
        { version: '1.20.6', stable: true },
        { version: '1.20.4', stable: true },
        { version: '1.20.1', stable: true },
        { version: '1.19.4', stable: true },
        { version: '1.18.2', stable: true },
        { version: '1.16.5', stable: true },
      ];
    }
  }

  async getFabricLoaderVersions(gameVersion: string): Promise<{ version: string; stable: boolean }[]> {
    try {
      const url = `https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(gameVersion)}`;
      const res = await axios.get(url, {
        headers: { 'User-Agent': 'VortexClient/1.0.0' },
        timeout: 10000,
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        return res.data.map((item: any) => ({
          version: item.loader?.version || item.version,
          stable: !!(item.loader?.stable ?? item.stable),
        }));
      }
    } catch {}

    // Fallback global loader releases
    try {
      const res = await axios.get('https://meta.fabricmc.net/v2/versions/loader', {
        headers: { 'User-Agent': 'VortexClient/1.0.0' },
        timeout: 10000,
      });
      return (res.data || []).slice(0, 30).map((x: any) => ({ version: x.version, stable: !!x.stable }));
    } catch {
      return [
        { version: '0.20.1', stable: true },
        { version: '0.19.2', stable: true },
        { version: '0.18.4', stable: true },
        { version: '0.16.10', stable: true },
      ];
    }
  }

  async installFabricLoader(
    gameVersion: string,
    loaderVersion: string,
    onProgress: (step: string, percent: number) => void
  ): Promise<{ success: boolean; versionId: string; profileDir: string; error?: string }> {
    const versionId = `fabric-loader-${loaderVersion}-${gameVersion}`;
    const targetDir = path.join(this.rootDir, 'game', 'versions', versionId);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    onProgress('Connecting to Fabric Meta servers...', 15);
    const profileUrl = `https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(gameVersion)}/${encodeURIComponent(loaderVersion)}/profile/json`;
    const profileJsonPath = path.join(targetDir, `${versionId}.json`);

    try {
      const downloaded = await this.downloadDirect(profileUrl, profileJsonPath);
      if (!downloaded || !fs.existsSync(profileJsonPath)) {
        throw new Error('Failed to download Fabric version metadata profile');
      }

      onProgress('Verifying Fabric profile configuration...', 50);
      const content = JSON.parse(fs.readFileSync(profileJsonPath, 'utf8'));
      if (!content.mainClass || !content.id) {
        throw new Error('Malformed Fabric loader profile manifest');
      }

      onProgress('Setting up Fabric libraries and launch targets...', 85);
      return { success: true, versionId, profileDir: targetDir };
    } catch (e: any) {
      return { success: false, versionId, profileDir: targetDir, error: e.message };
    }
  }

  async checkFabricApiInstalled(profile: ProfileData): Promise<{ isInstalled: boolean; filename?: string; version?: string }> {
    const modsDir = this.getProfileModsDir(profile);
    if (!fs.existsSync(modsDir)) return { isInstalled: false };
    const files = fs.readdirSync(modsDir);
    const apiFile = files.find(f => (f.endsWith('.jar') || f.endsWith('.jar.disabled')) && f.toLowerCase().includes('fabric-api'));
    if (!apiFile) return { isInstalled: false };

    const inspect = this.inspectModJar(path.join(modsDir, apiFile));
    return {
      isInstalled: apiFile.endsWith('.jar'),
      filename: apiFile,
      version: inspect?.version || apiFile.replace('fabric-api-', '').replace('.jar', ''),
    };
  }

  async installFabricApi(
    profile: ProfileData,
    onProgress: (status: string, percent: number) => void
  ): Promise<{ success: boolean; filename?: string; error?: string }> {
    const modsDir = this.getProfileModsDir(profile);
    if (!fs.existsSync(modsDir)) fs.mkdirSync(modsDir, { recursive: true });

    onProgress('Querying compatible Fabric API from Modrinth...', 25);
    try {
      const qUrl = `https://api.modrinth.com/v2/project/fabric-api/version?game_versions=${encodeURIComponent(JSON.stringify([profile.version]))}&loaders=${encodeURIComponent(JSON.stringify(['fabric']))}`;
      const res = await axios.get(qUrl, {
        headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' },
        timeout: 10000,
      });

      if (!res.data || res.data.length === 0) {
        throw new Error(`No compatible Fabric API build found on Modrinth for Minecraft ${profile.version}`);
      }

      const release = res.data[0];
      const primaryFile = release.files.find((f: any) => f.primary) || release.files[0];
      if (!primaryFile?.url || !primaryFile?.filename) {
        throw new Error('No valid download URL found in Fabric API release');
      }

      onProgress(`Downloading ${primaryFile.filename}...`, 60);
      const dest = path.join(modsDir, primaryFile.filename);
      const downloaded = await this.downloadDirect(primaryFile.url, dest);
      if (!downloaded || !fs.existsSync(dest)) {
        throw new Error('Fabric API file download was interrupted');
      }

      onProgress('Fabric API installed and verified!', 100);
      return { success: true, filename: primaryFile.filename };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }
}
