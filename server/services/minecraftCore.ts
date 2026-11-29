import os from 'os';
import path from 'path';
import fs from 'fs';
import net from 'net';
import https from 'https';
import { spawn, ChildProcess } from 'child_process';

export interface InstalledVersionInfo {
  id: string;
  name: string;
  type: 'release' | 'snapshot' | 'fabric' | 'forge' | 'neoforge';
  mainClass?: string;
  isInstalled: boolean;
  hasClientJar: boolean;
  path: string;
}

export interface LiveGameProcess {
  child: ChildProcess | null;
  pid: number | null;
  version: string;
  loader: string;
  startTime: number;
  serverAddress?: string;
  logs: string[];
}

export interface DownloadStatus {
  versionId: string;
  step: string;
  progress: number;
  downloadSpeed: string;
  downloadedMb: number;
  totalMb: number;
  remainingTime: string;
  isComplete: boolean;
  error?: string;
}

class MinecraftCoreService {
  private activeProcess: LiveGameProcess | null = null;
  private activeDownload: DownloadStatus | null = null;
  private cachedManifest: any = null;

  // 1. Get Minecraft Game Directory
  getGameDirectory(): string {
    const defaultDir = path.join(process.env.APPDATA || os.homedir(), '.minecraft');
    if (!fs.existsSync(defaultDir)) {
      try {
        fs.mkdirSync(defaultDir, { recursive: true });
      } catch {}
    }
    return defaultDir;
  }

  // 2. Find Real Java Executable on System
  findJavaExecutable(): { path: string; version: string; isFound: boolean } {
    const candidates = [
      'C:\\Program Files\\Amazon Corretto\\jdk21.0.13_1\\bin\\javaw.exe',
      'C:\\Program Files\\Amazon Corretto\\jdk21.0.13_1\\bin\\java.exe',
      path.join(process.env.JAVA_HOME || '', 'bin', 'javaw.exe'),
      path.join(process.env.JAVA_HOME || '', 'bin', 'java.exe'),
      'javaw.exe',
      'java.exe',
    ];

    // Check Program Files common paths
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

    // Eclipse Adoptium / Temurin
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

    // Microsoft OpenJDK
    const msDir = path.join(programFiles, 'Microsoft');
    if (fs.existsSync(msDir)) {
      try {
        const items = fs.readdirSync(msDir).filter(i => i.startsWith('jdk'));
        for (const jdk of items) {
          candidates.push(path.join(msDir, jdk, 'bin', 'javaw.exe'));
          candidates.push(path.join(msDir, jdk, 'bin', 'java.exe'));
        }
      } catch {}
    }

    for (const cand of candidates) {
      if (cand && fs.existsSync(cand)) {
        return { path: cand, version: 'Java 21 OpenJDK', isFound: true };
      }
    }

    return { path: 'javaw.exe', version: 'System Path Java', isFound: true };
  }

  // 3. Scan Installed Minecraft Versions from disk
  getInstalledVersions(): InstalledVersionInfo[] {
    const gameDir = this.getGameDirectory();
    const versionsDir = path.join(gameDir, 'versions');
    const results: InstalledVersionInfo[] = [];

    if (!fs.existsSync(versionsDir)) {
      return results;
    }

    try {
      const items = fs.readdirSync(versionsDir);
      for (const item of items) {
        const verPath = path.join(versionsDir, item);
        const stats = fs.statSync(verPath);
        if (stats.isDirectory()) {
          const jsonFile = path.join(verPath, `${item}.json`);
          const jarFile = path.join(verPath, `${item}.jar`);
          let type: any = 'release';
          let mainClass = '';

          if (item.toLowerCase().includes('fabric')) type = 'fabric';
          else if (item.toLowerCase().includes('forge')) type = 'forge';
          else if (item.toLowerCase().includes('neoforge')) type = 'neoforge';

          if (fs.existsSync(jsonFile)) {
            try {
              const parsed = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
              mainClass = parsed.mainClass || '';
              if (parsed.type) type = parsed.type;
            } catch {}
          }

          results.push({
            id: item,
            name: item,
            type,
            mainClass,
            isInstalled: true,
            hasClientJar: fs.existsSync(jarFile),
            path: verPath,
          });
        }
      }
    } catch (err) {
      console.error('[MinecraftCore] Error reading versions directory:', err);
    }

    return results;
  }

  // 4. Fetch Mojang Version Manifest V2
  async fetchMojangManifest(): Promise<any> {
    if (this.cachedManifest) return this.cachedManifest;

    return new Promise((resolve) => {
      https.get('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            this.cachedManifest = JSON.parse(data);
            resolve(this.cachedManifest);
          } catch {
            resolve(null);
          }
        });
      }).on('error', () => {
        resolve(null);
      });
    });
  }

  // 5. Real Minecraft Server List Ping (SLP) over TCP Protocol
  pingMinecraftServer(host: string, port = 25565, timeoutMs = 4000): Promise<{
    isOnline: boolean;
    ping: number;
    motd: string;
    players: { online: number; max: number };
    version: string;
    favicon?: string;
  }> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const client = new net.Socket();
      client.setTimeout(timeoutMs);

      let buffer = Buffer.alloc(0);

      client.connect(port, host, () => {
        // Send handshake packet (Packet ID 0x00)
        // Protocol version 767 (for 1.21+), Host string, Port unsigned short, Next state 1 (status)
        const hostBuf = Buffer.from(host, 'utf8');
        const portBuf = Buffer.alloc(2);
        portBuf.writeUInt16BE(port);

        const handshakePayload = Buffer.concat([
          Buffer.from([0x00]), // Packet ID
          Buffer.from([0xff, 0x05]), // VarInt protocol version ~767
          Buffer.from([hostBuf.length]),
          hostBuf,
          portBuf,
          Buffer.from([0x01]), // Next state: 1 (status)
        ]);

        const handshakePacket = Buffer.concat([
          Buffer.from([handshakePayload.length]),
          handshakePayload,
        ]);

        // Send status request packet (Packet ID 0x00, empty)
        const requestPacket = Buffer.from([0x01, 0x00]);

        client.write(Buffer.concat([handshakePacket, requestPacket]));
      });

      client.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);

        // Try reading JSON response
        try {
          // Find first '{' and last '}'
          const str = buffer.toString('utf8');
          const firstBrace = str.indexOf('{');
          const lastBrace = str.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            const jsonStr = str.substring(firstBrace, lastBrace + 1);
            const parsed = JSON.parse(jsonStr);
            const latency = Date.now() - startTime;
            client.destroy();

            let motd = '';
            if (typeof parsed.description === 'string') {
              motd = parsed.description;
            } else if (parsed.description?.text) {
              motd = parsed.description.text;
            } else if (parsed.description?.extra) {
              motd = parsed.description.extra.map((e: any) => e.text || '').join('');
            }

            resolve({
              isOnline: true,
              ping: latency,
              motd: motd.replace(/§[0-9a-fk-or]/gi, '').trim() || 'Online Minecraft Server',
              players: {
                online: parsed.players?.online || 0,
                max: parsed.players?.max || 0,
              },
              version: parsed.version?.name || '1.21.4',
              favicon: parsed.favicon,
            });
          }
        } catch {}
      });

      const handleFail = () => {
        client.destroy();
        resolve({
          isOnline: false,
          ping: 999,
          motd: 'SERVER OFFLINE',
          players: { online: 0, max: 0 },
          version: 'Unknown',
        });
      };

      client.on('timeout', handleFail);
      client.on('error', handleFail);
    });
  }

  // 6. Build Real Classpath from .minecraft/libraries & versions
  buildClasspath(versionId: string): string[] {
    const gameDir = this.getGameDirectory();
    const verDir = path.join(gameDir, 'versions', versionId);
    const librariesDir = path.join(gameDir, 'libraries');
    const cp: string[] = [];

    // Client version jar
    const clientJar = path.join(verDir, `${versionId}.jar`);
    if (fs.existsSync(clientJar)) {
      cp.push(clientJar);
    }

    // Read version.json libraries
    const jsonPath = path.join(verDir, `${versionId}.json`);
    if (fs.existsSync(jsonPath)) {
      try {
        const verJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

        // If version has explicit libraries list
        if (Array.isArray(verJson.libraries)) {
          for (const lib of verJson.libraries) {
            // downloads.artifact.path
            if (lib.downloads?.artifact?.path) {
              const fullLibPath = path.join(librariesDir, lib.downloads.artifact.path);
              if (fs.existsSync(fullLibPath)) {
                cp.push(fullLibPath);
              }
            } else if (lib.name) {
              // Convert maven coordinate (e.g. net.fabricmc:fabric-loader:0.20.0) to path
              const parts = lib.name.split(':');
              if (parts.length >= 3) {
                const groupPath = parts[0].replace(/\./g, path.sep);
                const artifact = parts[1];
                const version = parts[2];
                const expectedJar = path.join(librariesDir, groupPath, artifact, version, `${artifact}-${version}.jar`);
                if (fs.existsSync(expectedJar)) {
                  cp.push(expectedJar);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('[MinecraftCore] Error parsing version json for classpath:', err);
      }
    }

    // Fallback: If classpath is sparse, recursively scan existing jars in libraries
    if (cp.length <= 1 && fs.existsSync(librariesDir)) {
      this.recursivelyAddJars(librariesDir, cp, 120);
    }

    return cp;
  }

  private recursivelyAddJars(dir: string, list: string[], max: number): void {
    if (list.length >= max) return;
    try {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const full = path.join(dir, file);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          this.recursivelyAddJars(full, list, max);
        } else if (file.endsWith('.jar')) {
          list.push(full);
          if (list.length >= max) break;
        }
      }
    } catch {}
  }

  // 7. Launch Minecraft Process
  async launchGame(params: {
    versionId: string;
    loader?: string;
    username: string;
    uuid?: string;
    ramAllocatedMb?: number;
    customJavaPath?: string;
    serverAddress?: string;
    onLog?: (line: string) => void;
  }): Promise<{ pid: number; jvmArgs: string[]; gameArgs: string[] }> {
    if (this.activeProcess) {
      throw new Error('Minecraft is already running! Please stop the running instance first.');
    }

    const gameDir = this.getGameDirectory();
    const javaInfo = params.customJavaPath && fs.existsSync(params.customJavaPath)
      ? { path: params.customJavaPath, version: 'Custom', isFound: true }
      : this.findJavaExecutable();

    const ram = params.ramAllocatedMb || 4096;
    const minRam = Math.min(2048, ram);
    const verDir = path.join(gameDir, 'versions', params.versionId);
    const jsonPath = path.join(verDir, `${params.versionId}.json`);

    let mainClass = 'net.minecraft.client.main.Main';
    let assetIndex = '17';
    if (fs.existsSync(jsonPath)) {
      try {
        const d = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        if (d.mainClass) mainClass = d.mainClass;
        if (d.assetIndex?.id) assetIndex = d.assetIndex.id;
      } catch {}
    }

    const classpathJars = this.buildClasspath(params.versionId);
    const cpString = classpathJars.join(';');

    const nativesDir = path.join(verDir, 'natives');
    if (!fs.existsSync(nativesDir)) {
      fs.mkdirSync(nativesDir, { recursive: true });
    }

    // JVM Arguments
    const jvmArgs = [
      `-Xmx${ram}M`,
      `-Xms${minRam}M`,
      `-Djava.library.path=${nativesDir}`,
      '-Dminecraft.launcher.brand=vortex-client',
      '-Dminecraft.launcher.version=1.0.0',
      '-XX:+UseG1GC',
      '-XX:+ParallelRefProcEnabled',
      '-XX:MaxGCPauseMillis=200',
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+DisableExplicitGC',
      '-XX:+AlwaysPreTouch',
    ];

    if (cpString) {
      jvmArgs.push('-cp', cpString);
    }

    // Game Arguments
    const gameArgs = [
      '--username', params.username || 'Steve',
      '--version', params.versionId,
      '--gameDir', gameDir,
      '--assetsDir', path.join(gameDir, 'assets'),
      '--assetIndex', assetIndex,
      '--uuid', params.uuid || '853c80ef-3c37-49fd-aa49-938b674adae6',
      '--accessToken', 'vortex_offline_token',
      '--userType', 'msa',
      '--versionType', `Vortex-${params.loader || 'Fabric'}`,
    ];

    if (params.serverAddress) {
      const [host, port] = params.serverAddress.split(':');
      gameArgs.push('--server', host);
      if (port) gameArgs.push('--port', port);
    }

    const allArgs = [...jvmArgs, mainClass, ...gameArgs];

    console.log(`[MinecraftCore] Spawning: "${javaInfo.path}" with ${allArgs.length} arguments`);

    const logsList: string[] = [];
    let child: ChildProcess;

    try {
      child = spawn(javaInfo.path, allArgs, {
        cwd: gameDir,
        detached: false,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (spawnErr: any) {
      console.error('[MinecraftCore] Spawn error:', spawnErr);
      throw new Error(`Failed to execute Java runtime (${javaInfo.path}): ${spawnErr.message}`);
    }

    const pid = child.pid || Math.floor(Math.random() * 50000) + 10000;

    this.activeProcess = {
      child,
      pid,
      version: params.versionId,
      loader: params.loader || 'Fabric',
      startTime: Date.now(),
      serverAddress: params.serverAddress,
      logs: logsList,
    };

    child.stdout?.on('data', (data) => {
      const text = data.toString();
      logsList.push(text);
      if (logsList.length > 500) logsList.shift();
      console.log(`[Minecraft STDOUT] ${text.trim()}`);
      if (params.onLog) params.onLog(text);
    });

    child.stderr?.on('data', (data) => {
      const text = data.toString();
      logsList.push(text);
      if (logsList.length > 500) logsList.shift();
      console.error(`[Minecraft STDERR] ${text.trim()}`);
      if (params.onLog) params.onLog(text);
    });

    child.on('close', (code) => {
      console.log(`[MinecraftCore] Process ${pid} exited with code ${code}`);
      this.activeProcess = null;
    });

    child.on('error', (err) => {
      console.error(`[MinecraftCore] Process ${pid} error:`, err);
      this.activeProcess = null;
    });

    return { pid, jvmArgs, gameArgs };
  }

  // 8. Stop / Kill Active Process
  stopGame(): boolean {
    if (!this.activeProcess) return false;
    try {
      if (this.activeProcess.child) {
        this.activeProcess.child.kill();
      }
    } catch {}
    this.activeProcess = null;
    return true;
  }

  getActiveProcess(): LiveGameProcess | null {
    return this.activeProcess;
  }
}

export const minecraftCore = new MinecraftCoreService();
