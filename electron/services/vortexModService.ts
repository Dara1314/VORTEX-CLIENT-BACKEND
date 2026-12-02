import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

const AdmZip = require('adm-zip');

export interface VortexModStatus {
  gameDir: string;
  systemMinecraftDir: string | null;
  systemMinecraftExists: boolean;
  minecraftVersion: string;
  minecraftInstalled: boolean;
  fabricInstalled: boolean;
  fabricLoaderVersion: string | null;
  fabricApiInstalled: boolean;
  fabricApiVersion: string | null;
  vortexModInstalled: boolean;
  vortexModStatus: 'INSTALLED' | 'NOT_INSTALLED' | 'OUTDATED' | 'CORRUPTED';
  installedModVersion: string | null;
  bundledModVersion: string;
  bundledJarPath: string | null;
  installedJarPath: string | null;
  missingDependencies: string[];
  configDir: string;
  configFilesPresent: {
    configJson: boolean;
    hudJson: boolean;
    modulesJson: boolean;
    profilesJson: boolean;
  };
}

export class VortexModService {
  private readonly BUNDLED_VERSION = '1.0.0';

  private getDefaultGameDir(): string {
    return path.join(os.homedir(), '.vortex-client', 'game');
  }

  private getSystemMinecraftDir(): string | null {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    const mcDir = path.join(appData, '.minecraft');
    return mcDir;
  }

  public resolveGameDir(customGameDir?: string): string {
    if (customGameDir && customGameDir.trim()) {
      return path.resolve(customGameDir.trim());
    }
    return this.getDefaultGameDir();
  }

  public getBundledJarPath(): string | null {
    const candidates = [
      path.join(__dirname, '..', '..', 'data', 'mods', 'vortex-f1-1.0.0.jar'),
      path.join(__dirname, '..', 'data', 'mods', 'vortex-f1-1.0.0.jar'),
      path.resolve('data/mods/vortex-f1-1.0.0.jar'),
      path.resolve('vortex-f1-mod/build/libs/vortex-f1-1.0.0.jar'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).size > 2048) {
        return c;
      }
    }
    return null;
  }

  private sha256(filePath: string): string {
    const buf = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(buf).digest('hex');
  }

  private inspectModJar(jarPath: string): { valid: boolean; id?: string; version?: string } {
    try {
      const zip = new AdmZip(jarPath);
      const entry = zip.getEntry('fabric.mod.json');
      if (!entry) return { valid: false };
      const parsed = JSON.parse(entry.getData().toString('utf8'));
      return {
        valid: parsed.id === 'vortex_f1',
        id: parsed.id,
        version: parsed.version,
      };
    } catch {
      return { valid: false };
    }
  }

  public getStatus(customGameDir?: string): VortexModStatus {
    const gameDir = this.resolveGameDir(customGameDir);
    const sysMc = this.getSystemMinecraftDir();
    const sysExists = Boolean(sysMc && fs.existsSync(sysMc));

    const versionsDir = path.join(gameDir, 'versions');
    const modsDir = path.join(gameDir, 'mods');
    const configDir = path.join(gameDir, 'config', 'vortex');

    const mcJar1214 = path.join(versionsDir, '1.21.4', '1.21.4.jar');
    const minecraftInstalled =
      (fs.existsSync(mcJar1214) && fs.statSync(mcJar1214).size > 1_000_000) ||
      (fs.existsSync(path.join(gameDir, 'client.jar')) && fs.statSync(path.join(gameDir, 'client.jar')).size > 1_000_000);

    // Detect Fabric Loader 1.21.4
    let fabricLoaderVersion: string | null = null;
    if (fs.existsSync(versionsDir)) {
      const dirs = fs.readdirSync(versionsDir);
      const fabricDir = dirs.find((d) => /^fabric-loader-.*-1\.21\.4$/i.test(d));
      if (fabricDir) {
        const m = fabricDir.match(/^fabric-loader-(.+)-1\.21\.4$/i);
        fabricLoaderVersion = m ? m[1] : fabricDir;
      }
    }
    const fabricInstalled = Boolean(fabricLoaderVersion);

    // Detect Fabric API & vortex_f1 JAR inside mods/
    let fabricApiInstalled = false;
    let fabricApiVersion: string | null = null;
    let installedJarPath: string | null = null;
    let installedModVersion: string | null = null;
    let modValid = false;

    if (fs.existsSync(modsDir)) {
      const files = fs.readdirSync(modsDir);
      for (const f of files) {
        if (!f.endsWith('.jar')) continue;
        const lower = f.toLowerCase();
        if (lower.startsWith('fabric-api')) {
          fabricApiInstalled = true;
          const vm = f.match(/fabric-api-([^.]+(?:\.[^.]+)*)\.jar/i);
          fabricApiVersion = vm ? vm[1] : 'Installed';
        }
        if (lower.includes('vortex-f1') || lower.includes('vortex_f1')) {
          const full = path.join(modsDir, f);
          installedJarPath = full;
          const info = this.inspectModJar(full);
          modValid = info.valid;
          installedModVersion = info.version || null;
        }
      }
    }

    const bundledJarPath = this.getBundledJarPath();
    let vortexModStatus: VortexModStatus['vortexModStatus'] = 'NOT_INSTALLED';
    if (installedJarPath) {
      if (!modValid) {
        vortexModStatus = 'CORRUPTED';
      } else if (installedModVersion !== this.BUNDLED_VERSION) {
        vortexModStatus = 'OUTDATED';
      } else if (bundledJarPath && this.sha256(installedJarPath) !== this.sha256(bundledJarPath)) {
        vortexModStatus = 'OUTDATED';
      } else {
        vortexModStatus = 'INSTALLED';
      }
    }

    const missingDependencies: string[] = [];
    if (!minecraftInstalled) missingDependencies.push('Minecraft 1.21.4 Client');
    if (!fabricInstalled) missingDependencies.push('Fabric Loader (1.21.4)');
    if (!fabricApiInstalled) missingDependencies.push('Fabric API (0.119.4+1.21.4)');

    return {
      gameDir,
      systemMinecraftDir: sysMc,
      systemMinecraftExists: sysExists,
      minecraftVersion: '1.21.4',
      minecraftInstalled,
      fabricInstalled,
      fabricLoaderVersion,
      fabricApiInstalled,
      fabricApiVersion,
      vortexModInstalled: Boolean(installedJarPath && modValid),
      vortexModStatus,
      installedModVersion,
      bundledModVersion: this.BUNDLED_VERSION,
      bundledJarPath,
      installedJarPath,
      missingDependencies,
      configDir,
      configFilesPresent: {
        configJson: fs.existsSync(path.join(configDir, 'config.json')),
        hudJson: fs.existsSync(path.join(configDir, 'hud.json')),
        modulesJson: fs.existsSync(path.join(configDir, 'modules.json')),
        profilesJson: fs.existsSync(path.join(configDir, 'profiles.json')),
      },
    };
  }

  public ensureDefaultConfigs(gameDir: string, overwrite = false): void {
    const configDir = path.join(gameDir, 'config', 'vortex');
    if (!fs.existsSync(configDir)) fs.mkdirSync(configDir, { recursive: true });

    const defaults: Record<string, any> = {
      'config.json': {
        menuKeyCode: 290, // GLFW_KEY_F1
        menuKeyName: 'F1',
        smoothAnimations: true,
        showBackgroundBlurTint: true,
        modVersion: this.BUNDLED_VERSION,
        activeProfile: 'Default',
      },
      'modules.json': {
        modules: {
          camera: { enabled: true, settings: { hurtCam: 1.0, dynamicFov: true, cleanF5: false } },
          animations: { enabled: true, settings: { classicSwing: true, swingSpeed: 1.0, reduceEquip: true } },
          armor_bar: { enabled: false, settings: { barColor: -12927496, showNumbers: true } },
          armor_status: { enabled: true, settings: { layout: 'Horizontal', durability: 'Percentage', spacing: 4, showMainhand: true } },
          attack_indicator: { enabled: false, settings: { hideVanilla: false, showHudBar: true, readyColor: -14503604 } },
          block_overlay: { enabled: true, settings: { outlineColor: -1096636, chroma: false } },
          block_indicator: { enabled: false, settings: { showNamespace: false, showHarvest: true } },
          boss_bar: { enabled: false, settings: { hideBossBar: false } },
          fps_counter: { enabled: true, settings: { textColor: -1, showBg: true, prefix: 'FPS: ', highlightGreen: false } },
          cps_counter: { enabled: true, settings: { showRight: true, separator: ' | ', textColor: -1, showBg: true } },
          keystrokes: { enabled: true, settings: { showMouse: true, showSpace: true, showCps: true, pressedColor: -1096636, textColor: -1 } },
          potion_effects: { enabled: true, settings: { showTimer: true, compact: false } },
          crosshair: { enabled: false, settings: { style: 'Plus', size: 6, thickness: 2, gap: 2, centerDot: false, color: -14503604 } },
          coordinates: { enabled: false, settings: { format: 'Stacked', showDirection: true, showBiome: true, decimals: false, textColor: -460036, showBg: true } },
          ping_display: { enabled: false, settings: { showUnit: true, colorCode: true, textColor: -1 } },
          scoreboard: { enabled: true, settings: { hideNumbers: true, hideScoreboard: false } },
          zoom: { enabled: true, settings: { zoomKey: 67, zoomLevel: 4.0, smoothZoom: true, toggleMode: false, scrollAdjust: true } },
          uhc_overlay: { enabled: false, settings: { trackGapples: true, trackGold: true, showAbsorption: true } },
          backpacks: { enabled: false, settings: { maxSlots: 9 } },
          auto_text: { enabled: false, settings: { autoGg: true, ggMessage: 'gg', cooldown: 10 } },
          auto_hide_hud: { enabled: false, settings: { idleSeconds: 8, idleOpacity: 0.15 } },
        },
      },
      'hud.json': {
        widgets: {
          fps_counter: { x: 12, y: 12, scale: 1.0, bgAlpha: 135 },
          coordinates: { x: 12, y: 36, scale: 1.0, bgAlpha: 135 },
          cps_counter: { x: 12, y: 74, scale: 1.0, bgAlpha: 135 },
          keystrokes: { x: 12, y: 100, scale: 1.0, bgAlpha: 135 },
          ping_display: { x: 12, y: 200, scale: 1.0, bgAlpha: 135 },
          potion_effects: { x: 12, y: 230, scale: 1.0, bgAlpha: 135 },
          uhc_overlay: { x: 12, y: 330, scale: 1.0, bgAlpha: 135 },
          armor_bar: { x: 12, y: 382, scale: 1.0, bgAlpha: 135 },
          armor_status: { x: 12, y: 410, scale: 1.0, bgAlpha: 135 },
          block_indicator: { x: 160, y: 12, scale: 1.0, bgAlpha: 135 },
          backpacks: { x: 160, y: 50, scale: 1.0, bgAlpha: 145 },
          attack_indicator: { x: 160, y: 415, scale: 1.0, bgAlpha: 135 },
        },
      },
      'profiles.json': {
        activeProfile: 'Default',
        defaultProfile: 'Default',
        profiles: {
          Default: {
            name: 'Default',
            updatedAt: new Date().toISOString(),
            moduleStates: {
              camera: true,
              animations: true,
              armor_status: true,
              block_overlay: true,
              fps_counter: true,
              cps_counter: true,
              keystrokes: true,
              potion_effects: true,
              scoreboard: true,
              zoom: true,
            },
            moduleSettings: {},
            hudLayouts: {},
          },
        },
      },
    };

    for (const [filename, content] of Object.entries(defaults)) {
      const target = path.join(configDir, filename);
      if (overwrite || !fs.existsSync(target)) {
        fs.writeFileSync(target, JSON.stringify(content, null, 2), 'utf8');
      }
    }
  }

  public installOrRepairMod(customGameDir?: string, mode: 'install' | 'update' | 'repair' = 'install'): {
    success: boolean;
    message?: string;
    error?: string;
    status?: VortexModStatus;
  } {
    const gameDir = this.resolveGameDir(customGameDir);
    const bundled = this.getBundledJarPath();
    if (!bundled) {
      return {
        success: false,
        error: 'Bundled vortex-f1-1.0.0.jar not found. Build the Fabric mod first.',
      };
    }

    const modsDir = path.join(gameDir, 'mods');
    if (!fs.existsSync(modsDir)) fs.mkdirSync(modsDir, { recursive: true });

    // Remove older/corrupted vortex-f1-*.jar versions before copying fresh JAR
    for (const f of fs.readdirSync(modsDir)) {
      if ((f.toLowerCase().includes('vortex-f1') || f.toLowerCase().includes('vortex_f1')) && f.endsWith('.jar')) {
        try {
          fs.unlinkSync(path.join(modsDir, f));
        } catch {}
      }
    }

    const destJar = path.join(modsDir, `vortex-f1-${this.BUNDLED_VERSION}.jar`);
    fs.copyFileSync(bundled, destJar);

    // Do NOT overwrite existing user configs without permission
    this.ensureDefaultConfigs(gameDir, false);

    const verified = this.inspectModJar(destJar);
    if (!verified.valid) {
      return { success: false, error: 'Copied JAR failed fabric.mod.json verification.' };
    }

    const verb = mode === 'repair' ? 'Repaired' : mode === 'update' ? 'Updated' : 'Installed';
    return {
      success: true,
      message: `${verb} VORTEX F1 Mod v${this.BUNDLED_VERSION} into ${modsDir}`,
      status: this.getStatus(gameDir),
    };
  }

  public removeMod(customGameDir?: string, confirmed = false): {
    success: boolean;
    message?: string;
    error?: string;
    status?: VortexModStatus;
  } {
    if (!confirmed) {
      return { success: false, error: 'Explicit user confirmation required to remove VORTEX F1 mod.' };
    }
    const gameDir = this.resolveGameDir(customGameDir);
    const modsDir = path.join(gameDir, 'mods');
    let removed = 0;
    if (fs.existsSync(modsDir)) {
      for (const f of fs.readdirSync(modsDir)) {
        if (f.toLowerCase().includes('vortex-f1') || f.toLowerCase().includes('vortex_f1')) {
          try {
            fs.unlinkSync(path.join(modsDir, f));
            removed++;
          } catch {}
        }
      }
    }
    return {
      success: true,
      message: removed > 0 ? `Removed ${removed} VORTEX F1 mod file(s) from ${modsDir}` : 'VORTEX F1 mod was not installed.',
      status: this.getStatus(gameDir),
    };
  }

  private readJsonSafe(filePath: string, fallback: any) {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
    } catch {}
    return fallback;
  }

  public getConfigBundle(customGameDir?: string) {
    const gameDir = this.resolveGameDir(customGameDir);
    this.ensureDefaultConfigs(gameDir, false);
    const configDir = path.join(gameDir, 'config', 'vortex');
    return {
      configDir,
      config: this.readJsonSafe(path.join(configDir, 'config.json'), {}),
      modules: this.readJsonSafe(path.join(configDir, 'modules.json'), { modules: {} }),
      hud: this.readJsonSafe(path.join(configDir, 'hud.json'), { widgets: {} }),
      profiles: this.readJsonSafe(path.join(configDir, 'profiles.json'), { activeProfile: 'Default', defaultProfile: 'Default', profiles: {} }),
    };
  }

  public saveConfigBundle(customGameDir: string | undefined, payload: { config?: any; modules?: any; hud?: any; profiles?: any }) {
    const gameDir = this.resolveGameDir(customGameDir);
    const configDir = path.join(gameDir, 'config', 'vortex');
    if (!fs.existsSync(configDir)) fs.mkdirSync(configDir, { recursive: true });

    if (payload.config) fs.writeFileSync(path.join(configDir, 'config.json'), JSON.stringify(payload.config, null, 2), 'utf8');
    if (payload.modules) fs.writeFileSync(path.join(configDir, 'modules.json'), JSON.stringify(payload.modules, null, 2), 'utf8');
    if (payload.hud) fs.writeFileSync(path.join(configDir, 'hud.json'), JSON.stringify(payload.hud, null, 2), 'utf8');
    if (payload.profiles) fs.writeFileSync(path.join(configDir, 'profiles.json'), JSON.stringify(payload.profiles, null, 2), 'utf8');

    return { success: true, bundle: this.getConfigBundle(gameDir) };
  }

  public resetConfigsWithPermission(customGameDir?: string) {
    const gameDir = this.resolveGameDir(customGameDir);
    this.ensureDefaultConfigs(gameDir, true);
    return { success: true, bundle: this.getConfigBundle(gameDir) };
  }

  public getDebugSnapshot(customGameDir?: string) {
    const status = this.getStatus(customGameDir);
    const bundle = this.getConfigBundle(customGameDir);
    const modsMap = bundle.modules?.modules || {};
    const totalModules = Object.keys(modsMap).length;
    const activeModules = Object.values(modsMap).filter((m: any) => m?.enabled).length;

    const latestLogPath = path.join(status.gameDir, 'logs', 'latest.log');
    const errorLogs: string[] = [];
    if (fs.existsSync(latestLogPath)) {
      try {
        const lines = fs.readFileSync(latestLogPath, 'utf8').split(/\r?\n/);
        for (const l of lines) {
          if (l.includes('[VORTEX F1 ERROR]') || (l.includes('vortex_f1') && l.includes('ERROR'))) {
            errorLogs.push(l);
          }
        }
      } catch {}
    }

    return {
      minecraftVersion: status.minecraftVersion,
      fabricLoaderVersion: status.fabricLoaderVersion || 'Not Detected',
      fabricApiVersion: status.fabricApiVersion || 'Not Detected',
      vortexModVersion: status.installedModVersion || 'Not Installed',
      installedModules: totalModules,
      activeModules,
      configPath: status.configDir,
      errorLogs: errorLogs.slice(-25),
      dependencyStatus:
        status.missingDependencies.length === 0 ? 'ALL DEPENDENCIES OK' : `MISSING: ${status.missingDependencies.join(', ')}`,
      compatibilityStatus:
        status.minecraftInstalled && status.fabricInstalled && status.vortexModStatus === 'INSTALLED'
          ? 'COMPATIBLE & READY'
          : 'ACTION REQUIRED',
      status,
    };
  }
}
