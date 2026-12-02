"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MinecraftLauncher = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
class MinecraftLauncher {
    db;
    logger;
    javaService;
    downloader;
    authService;
    runningProcess = null;
    currentStatus = { state: 'idle' };
    constructor(db, logger, javaService, downloader, authService) {
        this.db = db;
        this.logger = logger;
        this.javaService = javaService;
        this.downloader = downloader;
        this.authService = authService;
    }
    getStatus() {
        return this.currentStatus;
    }
    isRunning() {
        return this.runningProcess !== null && !this.runningProcess.killed;
    }
    getGameDirectory() {
        return this.downloader.getMinecraftRoot();
    }
    killGame() {
        if (this.runningProcess) {
            this.logger.log('minecraft', 'Terminating running Minecraft instance by user request');
            this.runningProcess.kill();
            this.runningProcess = null;
            this.currentStatus = { state: 'finished', stepMessage: 'Minecraft stopped' };
        }
    }
    /**
     * Executes the 14-step verified pre-launch sequence and starts Minecraft
     */
    async launch(profileId, onStatusChange) {
        if (this.isRunning()) {
            throw new Error('A Minecraft game instance is already running.');
        }
        const update = (status) => {
            this.currentStatus = status;
            if (onStatusChange)
                onStatusChange({ ...status });
        };
        try {
            // Step 1: Check Minecraft account
            update({ state: 'checking', stepMessage: 'Checking Minecraft account...' });
            const account = this.authService.getSelectedAccount();
            if (!account) {
                throw new Error('No Minecraft account selected. Please link an account or create a dev profile in Accounts.');
            }
            // Step 2: Check ownership / auth validity
            update({ state: 'checking', stepMessage: 'Validating authentication token & ownership...' });
            if (account.accountType === 'microsoft') {
                if (account.expiresAt < Date.now()) {
                    this.logger.log('auth', 'Minecraft session token expired, attempting automatic re-authentication...');
                    update({ state: 'checking', stepMessage: 'Refreshing Minecraft authentication session...' });
                    try {
                        const refreshed = await this.authService.refreshAccount(account.id);
                        account.accessToken = refreshed.accessToken;
                        account.expiresAt = refreshed.expiresAt;
                    }
                    catch (err) {
                        throw new Error('SESSION EXPIRED: Your Minecraft authentication session has expired. Please sign in again.');
                    }
                }
                if (account.isPremium === false) {
                    throw new Error('PREMIUM ACCOUNT REQUIRED: This account does not have Minecraft Java Edition ownership.');
                }
            }
            // Step 3: Check profile
            update({ state: 'checking', stepMessage: 'Loading profile configuration...' });
            const profileRow = this.db.queryOne('SELECT * FROM profiles WHERE id = ?', [profileId]);
            if (!profileRow) {
                throw new Error(`Profile ${profileId} not found`);
            }
            const profile = {
                id: profileRow.id,
                name: profileRow.name,
                minecraftVersion: profileRow.minecraft_version,
                modLoader: profileRow.mod_loader,
                loaderVersion: profileRow.loader_version,
                gameDir: profileRow.game_dir,
                javaPath: profileRow.java_path,
                minRam: profileRow.min_ram || 2,
                maxRam: profileRow.max_ram || 4,
                jvmArguments: profileRow.jvm_arguments,
                resolution: {
                    width: profileRow.resolution_w || 1280,
                    height: profileRow.resolution_h || 720,
                    fullscreen: profileRow.fullscreen === 1,
                },
                created: profileRow.created_at,
                lastPlayed: profileRow.last_played,
            };
            // Step 4: Check selected Minecraft version
            update({ state: 'checking', stepMessage: `Checking Minecraft version ${profile.minecraftVersion}...` });
            const mcRoot = profile.gameDir || this.downloader.getMinecraftRoot();
            const versionDir = path_1.default.join(mcRoot, 'versions', profile.minecraftVersion);
            const versionJsonPath = path_1.default.join(versionDir, `${profile.minecraftVersion}.json`);
            const clientJarPath = path_1.default.join(versionDir, `${profile.minecraftVersion}.jar`);
            if (!fs_1.default.existsSync(versionJsonPath) || !fs_1.default.existsSync(clientJarPath)) {
                update({ state: 'downloading', stepMessage: `Downloading missing Minecraft ${profile.minecraftVersion}...` });
                await this.downloader.installMinecraftVersion(profile.minecraftVersion, (task) => {
                    update({
                        state: 'downloading',
                        stepMessage: `Downloading ${task.name}: ${task.progress}% (${task.speedFormatted})`,
                        progressPercent: task.progress,
                    });
                });
            }
            // Step 5: Check Java
            update({ state: 'checking', stepMessage: 'Verifying Java runtime environment...' });
            const javaPath = this.resolveJavaExecutable(profile);
            const javaInfo = this.javaService.inspectJavaPath(javaPath);
            this.logger.log('launcher', `Using Java: ${javaPath} (${javaInfo?.version || 'Auto'})`);
            // Step 6: Check required libraries & classpath
            update({ state: 'preparing', stepMessage: 'Building classpath and loading libraries...' });
            const versionData = JSON.parse(fs_1.default.readFileSync(versionJsonPath, 'utf-8'));
            const librariesDir = path_1.default.join(mcRoot, 'libraries');
            const nativesDir = path_1.default.join(versionDir, 'natives');
            const classpathElements = [];
            const libraries = versionData.libraries || [];
            for (const lib of libraries) {
                const artifact = lib.downloads?.artifact;
                if (artifact && artifact.path) {
                    const libPath = path_1.default.join(librariesDir, artifact.path);
                    if (fs_1.default.existsSync(libPath)) {
                        classpathElements.push(libPath);
                    }
                }
            }
            // Add client.jar to classpath
            classpathElements.push(clientJarPath);
            // Step 6.5: Verify & Ensure Essential Assets (prevent NoSuchFileException in overlay render)
            update({ state: 'preparing', stepMessage: 'Verifying game assets, textures, and fonts...' });
            const assetIndexId = versionData.assetIndex?.id || profile.minecraftVersion;
            await this.downloader.ensureEssentialAssets(mcRoot, assetIndexId);
            // Step 7: Check mods folder & Vortex Cosmetics Integration (Section 9, 10, 11, 20)
            update({ state: 'preparing', stepMessage: 'Scanning mods and verifying VORTEX Cosmetics...' });
            const modsDir = path_1.default.join(mcRoot, 'mods');
            if (!fs_1.default.existsSync(modsDir)) {
                fs_1.default.mkdirSync(modsDir, { recursive: true });
            }
            // Ensure Vortex Cosmetics integration jar is deployed into profile mods
            const cosmeticsJarCandidates = [
                path_1.default.join(__dirname, '..', '..', 'data', 'cosmetics', 'vortex-cosmetics-1.0.0.jar'),
                path_1.default.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar'),
            ];
            const cosmeticsJarSource = cosmeticsJarCandidates.find((p) => fs_1.default.existsSync(p));
            const targetModJar = path_1.default.join(modsDir, 'vortex-cosmetics-1.0.0.jar');
            if (cosmeticsJarSource && !fs_1.default.existsSync(targetModJar)) {
                this.logger.log('minecraft', `Installing Vortex Cosmetics integration into ${targetModJar}...`);
                fs_1.default.copyFileSync(cosmeticsJarSource, targetModJar);
            }
            // Step 7.1: Resolve and cache equipped cape (Section 5, 12, 17)
            update({ state: 'preparing', stepMessage: 'Resolving equipped player cape...' });
            const vortexDir = path_1.default.join(mcRoot, '.vortex', 'capes');
            if (!fs_1.default.existsSync(vortexDir)) {
                fs_1.default.mkdirSync(vortexDir, { recursive: true });
            }
            let activeCape = null;
            const accountRow = this.db.queryOne('SELECT user_id FROM minecraft_accounts WHERE id = ?', [account.id]);
            const userId = account.userId || accountRow?.user_id || 'usr_admin_001';
            if (userId) {
                const equippedRow = this.db.queryOne('SELECT cape_id FROM equipped_capes WHERE user_id = ?', [userId]);
                if (equippedRow) {
                    activeCape = this.db.queryOne('SELECT * FROM capes WHERE id = ?', [equippedRow.cape_id]);
                }
            }
            const destTexture = path_1.default.join(vortexDir, 'active_cape.png');
            if (activeCape) {
                const texUrl = activeCape.texture_url || '';
                const texCandidates = [
                    path_1.default.join(__dirname, '..', '..', 'data', 'capes', 'textures', `${activeCape.id}.png`),
                    path_1.default.join(__dirname, '..', '..', 'public', 'capes', 'textures', `${activeCape.id}.png`),
                    path_1.default.resolve(`data/capes/textures/${activeCape.id}.png`),
                    path_1.default.resolve(`public/capes/textures/${activeCape.id}.png`),
                ];
                const srcTexture = texCandidates.find((p) => fs_1.default.existsSync(p));
                if (texUrl.startsWith('data:image/png;base64,')) {
                    fs_1.default.writeFileSync(destTexture, Buffer.from(texUrl.replace('data:image/png;base64,', ''), 'base64'));
                } else if (srcTexture) {
                    fs_1.default.copyFileSync(srcTexture, destTexture);
                }
                const capeConfig = {
                    enabled: true,
                    capeId: activeCape.id,
                    capeName: activeCape.name,
                    category: activeCape.category,
                    rarity: activeCape.rarity,
                    textureUrl: `http://localhost:4000/api/minecraft/cape/${encodeURIComponent(account.username)}.png`,
                    localTexturePath: destTexture,
                    syncedAt: new Date().toISOString(),
                };
                fs_1.default.writeFileSync(path_1.default.join(vortexDir, 'config.json'), JSON.stringify(capeConfig, null, 2));
                this.logger.log('minecraft', `[VORTEX CAPE] Attached equipped cape: ${activeCape.name} (${activeCape.id})`);
            }
            else {
                const fallbackCandidates = [
                    path_1.default.join(mcRoot, 'capes', 'equipped_cape.png'),
                    path_1.default.join(os.homedir(), '.vortex-client', 'game', 'capes', 'equipped_cape.png'),
                    path_1.default.join(__dirname, '..', '..', 'data', 'capes', 'textures', 'cape_vortex_founder.png'),
                    path_1.default.resolve('data/capes/textures/cape_vortex_founder.png'),
                ];
                const fallbackSrc = fallbackCandidates.find((p) => fs_1.default.existsSync(p));
                if (!fs_1.default.existsSync(destTexture) && fallbackSrc) {
                    fs_1.default.copyFileSync(fallbackSrc, destTexture);
                }
            }
            // Step 8: Build launch arguments
            update({ state: 'launching', stepMessage: 'Assembling JVM and game launch arguments...' });
            const jvmArgs = this.buildJvmArguments(profile, nativesDir, classpathElements, account);
            const gameArgs = this.buildGameArguments(versionData, profile, account, mcRoot);
            const fullArgs = [...jvmArgs, ...gameArgs];
            this.logger.log('minecraft', `Launching Minecraft with command:\n"${javaPath}" ${fullArgs.join(' ')}`);
            // Step 9: Start Minecraft process
            update({ state: 'launching', stepMessage: 'Starting Minecraft Java Edition...' });
            const child = (0, child_process_1.spawn)(javaPath, fullArgs, {
                cwd: mcRoot,
                stdio: ['ignore', 'pipe', 'pipe'],
                detached: false,
            });
            this.runningProcess = child;
            const pid = child.pid;
            this.logger.log('minecraft', `Process spawned successfully with PID: ${pid}`);
            // Update last played time in database
            this.db.run('UPDATE profiles SET last_played = ? WHERE id = ?', [Date.now(), profile.id]);
            update({ state: 'running', pid, stepMessage: `Minecraft Java Edition running (PID: ${pid})` });
            // Step 10: Stream logs
            child.stdout?.on('data', (data) => {
                const text = data.toString('utf-8');
                this.logger.log('minecraft', text.trim());
            });
            let stderrBuffer = '';
            child.stderr?.on('data', (data) => {
                const text = data.toString('utf-8');
                stderrBuffer += text;
                this.logger.log('minecraft', `[STDERR] ${text.trim()}`);
            });
            child.on('error', (err) => {
                this.logger.log('error', `Minecraft process error: ${err.message}`);
                this.runningProcess = null;
                update({ state: 'crashed', error: err.message, stepMessage: `Launch error: ${err.message}` });
            });
            child.on('exit', async (code, signal) => {
                this.logger.log('minecraft', `Minecraft process exited with code ${code}, signal: ${signal}`);
                this.runningProcess = null;
                if (code !== 0 && code !== null) {
                    // Check for crash reports in <mcRoot>/crash-reports
                    const crashReport = this.detectCrashReport(mcRoot);
                    let friendlyError = `Game crashed with exit code ${code}`;
                    const logDetails = crashReport || stderrBuffer || `Process exited with code ${code}. Check logs for details.`;
                    if (crashReport) {
                        // Check for NoSuchFileException (missing asset or library)
                        const noFileMatch = crashReport.match(/NoSuchFileException:\s*([^\r\n]+)/);
                        if (noFileMatch) {
                            const missingPath = noFileMatch[1].trim();
                            friendlyError = `Missing game file: ${path_1.default.basename(missingPath)}. Auto-repairing assets...`;
                            const hashMatch = missingPath.match(/objects[\\/]([a-f0-9]{2})[\\/]([a-f0-9]{40})/i);
                            if (hashMatch) {
                                const prefix = hashMatch[1];
                                const hash = hashMatch[2];
                                try {
                                    const objDest = path_1.default.join(mcRoot, 'assets', 'objects', prefix, hash);
                                    fs_1.default.mkdirSync(path_1.default.dirname(objDest), { recursive: true });
                                    const objUrl = `https://resources.download.minecraft.net/${prefix}/${hash}`;
                                    await this.downloader.downloadFile(objUrl, objDest, hash);
                                    friendlyError = `Missing asset auto-repaired (${hash.substring(0, 8)}). Ready to re-launch!`;
                                    this.logger.log('launcher', `Auto-repaired missing asset file: ${hash}`);
                                }
                                catch (err) {
                                    this.logger.log('error', `Failed to auto-repair asset: ${err.message}`);
                                }
                            }
                        }
                        else {
                            const descMatch = crashReport.match(/Description:\s*([^\r\n]+)/);
                            if (descMatch) {
                                friendlyError = `Crash detected: ${descMatch[1].trim()} (Exit code ${code})`;
                            }
                        }
                    }
                    update({
                        state: 'crashed',
                        error: friendlyError,
                        crashLog: logDetails,
                        stepMessage: friendlyError,
                    });
                }
                else {
                    update({ state: 'finished', stepMessage: 'Minecraft exited normally' });
                }
            });
        }
        catch (err) {
            this.logger.log('error', `Launch failed: ${err.message}`);
            update({ state: 'crashed', error: err.message, stepMessage: err.message });
            throw err;
        }
    }
    resolveJavaExecutable(profile) {
        if (profile.javaPath && fs_1.default.existsSync(profile.javaPath)) {
            return profile.javaPath;
        }
        const customSetting = this.db.queryOne('SELECT value FROM settings WHERE key = ?', ['javaPath']);
        if (customSetting && customSetting.value && fs_1.default.existsSync(customSetting.value)) {
            return customSetting.value;
        }
        const detected = this.javaService.detectJavaInstallations();
        if (detected.length > 0 && fs_1.default.existsSync(detected[0].path)) {
            return detected[0].path;
        }
        // Default fallback
        return process.platform === 'win32'
            ? 'C:\\Program Files\\Java\\jdk-21\\bin\\javaw.exe'
            : 'java';
    }
    buildJvmArguments(profile, nativesDir, classpath, account) {
        const args = [];
        // RAM allocation
        args.push(`-Xms${profile.minRam}G`);
        args.push(`-Xmx${profile.maxRam}G`);
        // Natives path
        args.push(`-Djava.library.path=${nativesDir}`);
        // Vortex Cosmetics Agent Attachment & Runtime System Properties
        const cosmeticsJar = path_1.default.resolve('data/cosmetics/vortex-cosmetics-1.0.0.jar');
        if (fs_1.default.existsSync(cosmeticsJar)) {
            args.push(`-javaagent:${cosmeticsJar}`);
        }
        if (account) {
            args.push(`-Dvortex.player.username=${account.username}`);
            args.push(`-Dvortex.player.uuid=${account.uuid}`);
        }
        args.push('-Dvortex.api.url=http://localhost:4000');
        // Custom user JVM arguments
        if (profile.jvmArguments && profile.jvmArguments.trim() !== '') {
            const parts = profile.jvmArguments.trim().split(/\s+/);
            args.push(...parts);
        }
        // Classpath argument
        const separator = process.platform === 'win32' ? ';' : ':';
        args.push('-cp');
        args.push(classpath.join(separator));
        return args;
    }
    buildGameArguments(versionData, profile, account, mcRoot) {
        const args = [];
        const mainClass = versionData.mainClass || 'net.minecraft.client.main.Main';
        // Push Main Class
        args.push(mainClass);
        // Substitutions map
        const vars = {
            '${auth_player_name}': account.username,
            '${version_name}': profile.minecraftVersion,
            '${game_directory}': mcRoot,
            '${assets_root}': path_1.default.join(mcRoot, 'assets'),
            '${assets_index_name}': versionData.assetIndex?.id || profile.minecraftVersion,
            '${auth_uuid}': account.uuid,
            '${auth_access_token}': account.accessToken || 'null',
            '${user_type}': account.accountType === 'microsoft' ? 'msa' : 'mojang',
            '${version_type}': 'release',
            '${resolution_width}': String(profile.resolution.width),
            '${resolution_height}': String(profile.resolution.height),
        };
        if (versionData.minecraftArguments) {
            // Legacy argument format (1.12 and below)
            const parts = versionData.minecraftArguments.split(' ');
            for (const part of parts) {
                let replaced = part;
                for (const [k, v] of Object.entries(vars)) {
                    replaced = replaced.split(k).join(v);
                }
                args.push(replaced);
            }
        }
        else if (versionData.arguments?.game) {
            // Modern argument format (1.13+)
            for (const item of versionData.arguments.game) {
                if (typeof item === 'string') {
                    let replaced = item;
                    for (const [k, v] of Object.entries(vars)) {
                        replaced = replaced.split(k).join(v);
                    }
                    args.push(replaced);
                }
            }
        }
        else {
            // Standard fallback arguments
            args.push('--username', account.username);
            args.push('--version', profile.minecraftVersion);
            args.push('--gameDir', mcRoot);
            args.push('--assetsDir', path_1.default.join(mcRoot, 'assets'));
            args.push('--assetIndex', versionData.assetIndex?.id || profile.minecraftVersion);
            args.push('--uuid', account.uuid);
            args.push('--accessToken', account.accessToken || 'null');
            args.push('--userType', account.accountType === 'microsoft' ? 'msa' : 'mojang');
            args.push('--versionType', 'release');
            args.push('--width', String(profile.resolution.width));
            args.push('--height', String(profile.resolution.height));
        }
        if (profile.resolution.fullscreen) {
            args.push('--fullscreen');
        }
        return args;
    }
    detectCrashReport(mcRoot) {
        const crashDir = path_1.default.join(mcRoot, 'crash-reports');
        if (!fs_1.default.existsSync(crashDir))
            return null;
        try {
            const files = fs_1.default.readdirSync(crashDir).filter(f => f.endsWith('.txt'));
            if (files.length === 0)
                return null;
            // Sort by newest
            files.sort((a, b) => {
                return fs_1.default.statSync(path_1.default.join(crashDir, b)).mtimeMs - fs_1.default.statSync(path_1.default.join(crashDir, a)).mtimeMs;
            });
            const newestCrash = path_1.default.join(crashDir, files[0]);
            return fs_1.default.readFileSync(newestCrash, 'utf-8');
        }
        catch {
            return null;
        }
    }
}
exports.MinecraftLauncher = MinecraftLauncher;
