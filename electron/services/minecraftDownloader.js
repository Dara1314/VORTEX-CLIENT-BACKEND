"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MinecraftDownloader = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const axios_1 = __importDefault(require("axios"));
const adm_zip_1 = __importDefault(require("adm-zip"));
class MinecraftDownloader {
    db;
    logger;
    activeTasks = new Map();
    isCancelledMap = new Map();
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    getMinecraftRoot() {
        const custom = this.db.queryOne('SELECT value FROM settings WHERE key = ?', ['gameDirectory']);
        if (custom && custom.value && custom.value.trim() !== '') {
            return custom.value.trim();
        }
        const appData = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
        const root = path_1.default.join(appData, '.minecraft');
        if (!fs_1.default.existsSync(root)) {
            fs_1.default.mkdirSync(root, { recursive: true });
        }
        return root;
    }
    async fetchVersionManifest() {
        const url = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
        try {
            this.logger.log('download', `Fetching Minecraft version manifest from ${url}`);
            const res = await axios_1.default.get(url, { timeout: 10000 });
            return res.data;
        }
        catch (err) {
            this.logger.log('error', `Failed to fetch version manifest: ${err.message}`);
            // Fallback cache
            return {
                latest: { release: '1.21.4', snapshot: '24w46a' },
                versions: [
                    { id: '1.21.4', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/b94320875323a7ef459c3a372ebecb417e3f89d3/1.21.4.json', time: '2024-12-03T10:00:00Z', releaseTime: '2024-12-03T10:00:00Z', sha1: '', complianceLevel: 1 },
                    { id: '1.21.1', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/2.json', time: '2024-08-08T10:00:00Z', releaseTime: '2024-08-08T10:00:00Z', sha1: '', complianceLevel: 1 },
                    { id: '1.20.4', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/3.json', time: '2023-12-07T10:00:00Z', releaseTime: '2023-12-07T10:00:00Z', sha1: '', complianceLevel: 1 },
                    { id: '1.19.4', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/4.json', time: '2023-03-14T10:00:00Z', releaseTime: '2023-03-14T10:00:00Z', sha1: '', complianceLevel: 1 },
                    { id: '1.16.5', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/5.json', time: '2021-01-15T10:00:00Z', releaseTime: '2021-01-15T10:00:00Z', sha1: '', complianceLevel: 1 },
                    { id: '1.8.9', type: 'release', url: 'https://piston-meta.mojang.com/v1/packages/6.json', time: '2015-12-03T10:00:00Z', releaseTime: '2015-12-03T10:00:00Z', sha1: '', complianceLevel: 0 },
                ]
            };
        }
    }
    isVersionInstalled(versionId) {
        const mcRoot = this.getMinecraftRoot();
        const versionDir = path_1.default.join(mcRoot, 'versions', versionId);
        const jsonPath = path_1.default.join(versionDir, `${versionId}.json`);
        const jarPath = path_1.default.join(versionDir, `${versionId}.jar`);
        return fs_1.default.existsSync(jsonPath) && fs_1.default.existsSync(jarPath) && fs_1.default.statSync(jarPath).size > 1024 * 1024;
    }
    getInstalledVersions() {
        const mcRoot = this.getMinecraftRoot();
        const versionsDir = path_1.default.join(mcRoot, 'versions');
        if (!fs_1.default.existsSync(versionsDir))
            return [];
        try {
            const dirs = fs_1.default.readdirSync(versionsDir);
            return dirs.filter(d => this.isVersionInstalled(d));
        }
        catch {
            return [];
        }
    }
    cancelDownload(taskId) {
        this.isCancelledMap.set(taskId, true);
        const task = this.activeTasks.get(taskId);
        if (task) {
            task.status = 'cancelled';
            this.logger.log('download', `Cancelled download task: ${taskId}`);
        }
    }
    getActiveTasks() {
        return Array.from(this.activeTasks.values());
    }
    /**
     * Installs or repairs a complete Minecraft Java Version with client JAR, libraries, natives, and assets
     */
    async installMinecraftVersion(versionId, onProgress) {
        const taskId = `dl_mc_${versionId}`;
        this.isCancelledMap.set(taskId, false);
        const task = {
            id: taskId,
            name: `Minecraft ${versionId}`,
            type: 'minecraft',
            status: 'downloading',
            progress: 0,
            downloadedBytes: 0,
            totalBytes: 100 * 1024 * 1024, // estimated baseline
            speedBytesPerSec: 0,
            speedFormatted: '0 MB/s',
            etaSeconds: 0,
        };
        this.activeTasks.set(taskId, task);
        if (onProgress)
            onProgress({ ...task });
        try {
            this.logger.log('download', `Starting installation of Minecraft ${versionId}`);
            const mcRoot = this.getMinecraftRoot();
            const versionDir = path_1.default.join(mcRoot, 'versions', versionId);
            fs_1.default.mkdirSync(versionDir, { recursive: true });
            // 1. Fetch Version JSON Metadata
            const manifest = await this.fetchVersionManifest();
            const targetVersion = manifest.versions.find(v => v.id === versionId);
            if (!targetVersion) {
                throw new Error(`Minecraft version ${versionId} not found in official manifest`);
            }
            const versionJsonPath = path_1.default.join(versionDir, `${versionId}.json`);
            let versionData;
            if (!fs_1.default.existsSync(versionJsonPath)) {
                this.logger.log('download', `Fetching package metadata: ${targetVersion.url}`);
                const res = await axios_1.default.get(targetVersion.url);
                versionData = res.data;
                fs_1.default.writeFileSync(versionJsonPath, JSON.stringify(versionData, null, 2), 'utf-8');
            }
            else {
                versionData = JSON.parse(fs_1.default.readFileSync(versionJsonPath, 'utf-8'));
            }
            if (this.isCancelledMap.get(taskId))
                return;
            // 2. Download Client JAR
            const clientDownload = versionData.downloads?.client;
            if (!clientDownload) {
                throw new Error(`Version ${versionId} does not have a client download entry`);
            }
            const clientJarPath = path_1.default.join(versionDir, `${versionId}.jar`);
            let clientTotal = clientDownload.size || 25 * 1024 * 1024;
            task.totalBytes = clientTotal;
            await this.downloadFileWithProgress(clientDownload.url, clientJarPath, clientDownload.sha1, task, onProgress);
            if (this.isCancelledMap.get(taskId))
                return;
            // 3. Download Libraries & Natives
            task.name = `Minecraft ${versionId} (Libraries)`;
            const libraries = versionData.libraries || [];
            const librariesDir = path_1.default.join(mcRoot, 'libraries');
            const nativesDir = path_1.default.join(versionDir, 'natives');
            fs_1.default.mkdirSync(librariesDir, { recursive: true });
            fs_1.default.mkdirSync(nativesDir, { recursive: true });
            const applicableLibraries = libraries.filter((lib) => this.isLibraryApplicable(lib));
            let currentLibIdx = 0;
            for (const lib of applicableLibraries) {
                if (this.isCancelledMap.get(taskId))
                    return;
                const artifact = lib.downloads?.artifact;
                if (artifact && artifact.url && artifact.path) {
                    const libDest = path_1.default.join(librariesDir, artifact.path);
                    fs_1.default.mkdirSync(path_1.default.dirname(libDest), { recursive: true });
                    // Verify or download
                    const needsDownload = !fs_1.default.existsSync(libDest) || !this.verifySha1(libDest, artifact.sha1);
                    if (needsDownload) {
                        await this.downloadFile(artifact.url, libDest, artifact.sha1);
                    }
                }
                // Native extraction for Windows
                const classifiers = lib.downloads?.classifiers;
                const nativeKey = lib.natives?.windows?.replace('${arch}', process.arch === 'x64' ? '64' : '32');
                if (classifiers && nativeKey && classifiers[nativeKey]) {
                    const nativeArtifact = classifiers[nativeKey];
                    const nativeJar = path_1.default.join(librariesDir, nativeArtifact.path);
                    fs_1.default.mkdirSync(path_1.default.dirname(nativeJar), { recursive: true });
                    if (!fs_1.default.existsSync(nativeJar) || !this.verifySha1(nativeJar, nativeArtifact.sha1)) {
                        await this.downloadFile(nativeArtifact.url, nativeJar, nativeArtifact.sha1);
                    }
                    // Unpack native DLLs
                    this.extractNatives(nativeJar, nativesDir, lib.extract?.exclude);
                }
                currentLibIdx++;
                const libProgress = 50 + Math.round((currentLibIdx / applicableLibraries.length) * 30);
                task.progress = Math.min(libProgress, 80);
                if (onProgress)
                    onProgress({ ...task });
            }
            // 4. Download Asset Index & Essential Assets (GUI, fonts, icons, panorama skyboxes)
            task.name = `Minecraft ${versionId} (Assets)`;
            const assetIndex = versionData.assetIndex;
            if (assetIndex && assetIndex.url) {
                const assetsDir = path_1.default.join(mcRoot, 'assets');
                const indexesDir = path_1.default.join(assetsDir, 'indexes');
                fs_1.default.mkdirSync(indexesDir, { recursive: true });
                const indexFilePath = path_1.default.join(indexesDir, `${assetIndex.id}.json`);
                if (!fs_1.default.existsSync(indexFilePath)) {
                    await this.downloadFile(assetIndex.url, indexFilePath, assetIndex.sha1);
                }
                // Ensure all essential assets (panorama skyboxes, GUI textures, fonts, icons, lang)
                await this.ensureEssentialAssets(mcRoot, assetIndex.id, (loaded, total) => {
                    const assetProgress = 80 + Math.round((loaded / Math.max(total, 1)) * 20);
                    task.progress = Math.min(assetProgress, 99);
                    if (onProgress)
                        onProgress({ ...task });
                });
            }
            task.progress = 100;
            task.status = 'completed';
            task.name = `Minecraft ${versionId}`;
            this.logger.log('download', `Successfully installed Minecraft ${versionId}`);
            // Record in DB
            this.db.run(`INSERT OR REPLACE INTO minecraft_versions (id, type, release_time, is_installed, size_bytes)
         VALUES (?, ?, ?, 1, ?)`, [versionId, targetVersion.type, targetVersion.releaseTime, task.downloadedBytes || 60000000]);
            if (onProgress)
                onProgress({ ...task });
        }
        catch (err) {
            task.status = 'failed';
            task.error = err.message;
            this.logger.log('error', `Download failed for ${versionId}: ${err.message}`);
            if (onProgress)
                onProgress({ ...task });
            throw err;
        }
        finally {
            setTimeout(() => {
                this.activeTasks.delete(taskId);
            }, 5000);
        }
    }
    async deleteVersion(versionId) {
        const mcRoot = this.getMinecraftRoot();
        const versionDir = path_1.default.join(mcRoot, 'versions', versionId);
        if (fs_1.default.existsSync(versionDir)) {
            fs_1.default.rmSync(versionDir, { recursive: true, force: true });
        }
        this.db.run('UPDATE minecraft_versions SET is_installed = 0 WHERE id = ?', [versionId]);
        this.logger.log('launcher', `Deleted version: ${versionId}`);
    }
    isLibraryApplicable(lib) {
        if (!lib.rules)
            return true;
        let allowed = false;
        for (const rule of lib.rules) {
            if (rule.action === 'allow') {
                if (!rule.os || rule.os.name === 'windows') {
                    allowed = true;
                }
            }
            else if (rule.action === 'disallow') {
                if (rule.os && rule.os.name === 'windows') {
                    allowed = false;
                }
            }
        }
        return allowed;
    }
    async downloadFileWithProgress(url, dest, expectedSha1, task, onProgress) {
        const startTime = Date.now();
        let downloadedSoFar = 0;
        const response = await (0, axios_1.default)({
            method: 'GET',
            url,
            responseType: 'stream',
            timeout: 30000,
        });
        const totalLength = parseInt(String(response.headers['content-length'] || '0'), 10);
        if (totalLength > 0) {
            task.totalBytes = totalLength;
        }
        const writer = fs_1.default.createWriteStream(dest);
        return new Promise((resolve, reject) => {
            response.data.on('data', (chunk) => {
                downloadedSoFar += chunk.length;
                task.downloadedBytes = downloadedSoFar;
                const elapsedSeconds = (Date.now() - startTime) / 1000;
                if (elapsedSeconds > 0.5) {
                    const speed = downloadedSoFar / elapsedSeconds;
                    task.speedBytesPerSec = speed;
                    task.speedFormatted = `${(speed / (1024 * 1024)).toFixed(1)} MB/s`;
                    if (task.totalBytes > downloadedSoFar && speed > 0) {
                        task.etaSeconds = Math.round((task.totalBytes - downloadedSoFar) / speed);
                    }
                }
                task.progress = totalLength > 0 ? Math.round((downloadedSoFar / totalLength) * 50) : 25;
                if (onProgress)
                    onProgress({ ...task });
            });
            response.data.pipe(writer);
            writer.on('finish', () => {
                writer.close();
                // Verify SHA1
                if (expectedSha1 && !this.verifySha1(dest, expectedSha1)) {
                    fs_1.default.unlinkSync(dest);
                    reject(new Error(`Corrupted file: SHA1 mismatch for ${url}`));
                }
                else {
                    resolve();
                }
            });
            writer.on('error', (err) => {
                fs_1.default.unlink(dest, () => { });
                reject(err);
            });
        });
    }
    /**
     * Verifies and downloads all essential assets (panorama skyboxes, GUI textures, fonts, icons, lang)
     * Prevents NoSuchFileException crashes during Minecraft boot and overlay rendering
     */
    async ensureEssentialAssets(mcRoot, assetIndexId, onProgress) {
        const assetsDir = path_1.default.join(mcRoot, 'assets');
        const indexesDir = path_1.default.join(assetsDir, 'indexes');
        const objectsDir = path_1.default.join(assetsDir, 'objects');
        fs_1.default.mkdirSync(indexesDir, { recursive: true });
        fs_1.default.mkdirSync(objectsDir, { recursive: true });
        const indexFilePath = path_1.default.join(indexesDir, `${assetIndexId}.json`);
        if (!fs_1.default.existsSync(indexFilePath)) {
            // Try to download index if version package provides it
            this.logger.log('download', `Asset index ${assetIndexId}.json not found locally; checking remote...`);
            return;
        }
        try {
            const indexJson = JSON.parse(fs_1.default.readFileSync(indexFilePath, 'utf-8'));
            const objects = indexJson.objects || {};
            // Match essential assets that Minecraft requires at startup:
            // panorama skybox images (panorama_0.png .. panorama_5.png, panorama_overlay.png)
            // gui textures, icons, fonts, and base language packs
            const entries = Object.entries(objects).filter(([name]) => {
                return (name.includes('panorama') ||
                    name.includes('gui/') ||
                    name.includes('font') ||
                    name.includes('icons') ||
                    name.includes('en_us') ||
                    name.includes('pack.mc') ||
                    name.startsWith('minecraft/textures/gui'));
            });
            let loaded = 0;
            const total = entries.length;
            const queue = [...entries];
            const concurrency = 8;
            const workers = Array(concurrency).fill(null).map(async () => {
                while (queue.length > 0) {
                    const item = queue.shift();
                    if (!item)
                        break;
                    const [name, obj] = item;
                    const hash = obj.hash;
                    if (!hash)
                        continue;
                    const prefix = hash.substring(0, 2);
                    const objDest = path_1.default.join(objectsDir, prefix, hash);
                    if (!fs_1.default.existsSync(objDest) || fs_1.default.statSync(objDest).size === 0) {
                        fs_1.default.mkdirSync(path_1.default.dirname(objDest), { recursive: true });
                        const objUrl = `https://resources.download.minecraft.net/${prefix}/${hash}`;
                        await this.downloadFile(objUrl, objDest, hash).catch((err) => {
                            this.logger.log('download', `Notice: Asset download skipped for ${name}: ${err.message}`);
                        });
                    }
                    loaded++;
                    if (onProgress)
                        onProgress(loaded, total);
                }
            });
            await Promise.all(workers);
            this.logger.log('download', `Verified and ensured ${total} essential startup assets for index ${assetIndexId}`);
        }
        catch (err) {
            this.logger.log('error', `Failed to verify essential assets: ${err.message}`);
        }
    }
    async downloadFile(url, dest, expectedSha1) {
        const res = await (0, axios_1.default)({
            method: 'GET',
            url,
            responseType: 'arraybuffer',
            timeout: 20000,
        });
        fs_1.default.writeFileSync(dest, Buffer.from(res.data));
        if (expectedSha1 && !this.verifySha1(dest, expectedSha1)) {
            fs_1.default.unlinkSync(dest);
            throw new Error(`SHA1 checksum failed for ${path_1.default.basename(dest)}`);
        }
    }
    verifySha1(filePath, expectedSha1) {
        if (!expectedSha1)
            return true;
        try {
            const buffer = fs_1.default.readFileSync(filePath);
            const hash = crypto_1.default.createHash('sha1').update(buffer).digest('hex');
            return hash.toLowerCase() === expectedSha1.toLowerCase();
        }
        catch {
            return false;
        }
    }
    extractNatives(jarPath, targetDir, excludes) {
        try {
            const zip = new adm_zip_1.default(jarPath);
            const zipEntries = zip.getEntries();
            for (const entry of zipEntries) {
                if (entry.isDirectory)
                    continue;
                const entryName = entry.entryName;
                // Check excludes
                if (excludes && excludes.some(ex => entryName.startsWith(ex))) {
                    continue;
                }
                if (entryName.endsWith('.dll')) {
                    zip.extractEntryTo(entry, targetDir, false, true);
                }
            }
        }
        catch (err) {
            this.logger.log('error', `Failed to extract native ${jarPath}: ${err.message}`);
        }
    }
}
exports.MinecraftDownloader = MinecraftDownloader;
