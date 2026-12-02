"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const axios_1 = __importDefault(require("axios"));
class ModService {
    db;
    logger;
    modrinthBase = 'https://api.modrinth.com/v2';
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    /**
     * Search mods from Modrinth API with real filters
     */
    async searchMods(query = '', loader, mcVersion, category) {
        try {
            const facets = [
                ['project_type:mod']
            ];
            if (loader && loader !== 'vanilla' && loader !== 'custom') {
                facets.push([`categories:${loader.toLowerCase()}`]);
            }
            if (mcVersion) {
                facets.push([`versions:${mcVersion}`]);
            }
            if (category && category !== 'all') {
                facets.push([`categories:${category.toLowerCase()}`]);
            }
            const params = {
                query: query.trim(),
                limit: 24,
                index: 'downloads',
                facets: JSON.stringify(facets),
            };
            this.logger.log('launcher', `Searching Modrinth mods: query="${query}", loader="${loader}", mcVersion="${mcVersion}"`);
            const res = await axios_1.default.get(`${this.modrinthBase}/search`, {
                params,
                headers: { 'User-Agent': 'VortexClient/1.0.0 (support@vortexclient.net)' },
                timeout: 8000,
            });
            return (res.data.hits || []).map((hit) => ({
                id: hit.project_id,
                slug: hit.slug,
                name: hit.title,
                description: hit.description,
                categories: hit.categories || [],
                loaders: (hit.categories || []).filter((c) => ['fabric', 'forge', 'neoforge', 'quilt'].includes(c)),
                gameVersions: hit.versions || [],
                iconUrl: hit.icon_url,
                downloads: hit.downloads || 0,
                follows: hit.follows || 0,
                author: hit.author || 'Mod Author',
                sourceUrl: `https://modrinth.com/mod/${hit.slug}`,
            }));
        }
        catch (err) {
            this.logger.log('error', `Failed to search Modrinth mods: ${err.message}`);
            return this.getCachedFallbackMods();
        }
    }
    /**
     * Get installed mods in profile's mods folder
     */
    getInstalledMods(gameDir, profileId) {
        const modsDir = path_1.default.join(gameDir, 'mods');
        if (!fs_1.default.existsSync(modsDir)) {
            fs_1.default.mkdirSync(modsDir, { recursive: true });
            return [];
        }
        try {
            const files = fs_1.default.readdirSync(modsDir);
            const installed = [];
            for (const file of files) {
                const isJar = file.endsWith('.jar');
                const isDisabled = file.endsWith('.jar.disabled');
                if (isJar || isDisabled) {
                    const cleanName = file.replace(/\.jar(\.disabled)?$/, '');
                    const filePath = path_1.default.join(modsDir, file);
                    // Check DB record
                    const dbMod = this.db.queryOne('SELECT * FROM mods WHERE profile_id = ? AND filename = ?', [profileId, file]);
                    installed.push({
                        id: dbMod?.id || `mod_${cleanName}`,
                        slug: cleanName.toLowerCase(),
                        name: dbMod?.name || cleanName.split(/[-_]/)[0],
                        description: dbMod?.description || `Installed local mod: ${file}`,
                        categories: dbMod?.categories ? JSON.parse(dbMod.categories) : ['utility'],
                        loaders: dbMod?.loaders ? JSON.parse(dbMod.loaders) : ['fabric'],
                        gameVersions: dbMod?.game_versions ? JSON.parse(dbMod.game_versions) : ['1.21.x'],
                        iconUrl: dbMod?.icon_url || undefined,
                        downloads: 0,
                        author: 'Local Installation',
                        filename: file,
                        isEnabled: !isDisabled,
                        isInstalled: true,
                    });
                }
            }
            return installed;
        }
        catch (err) {
            this.logger.log('error', `Failed to read mods directory: ${err.message}`);
            return [];
        }
    }
    /**
     * Download and install a mod jar directly into profile mods folder
     */
    async installMod(mod, gameDir, profileId, mcVersion, loader) {
        const modsDir = path_1.default.join(gameDir, 'mods');
        fs_1.default.mkdirSync(modsDir, { recursive: true });
        this.logger.log('download', `Fetching latest version for mod: ${mod.slug} (${loader}, ${mcVersion})`);
        // Fetch versions from Modrinth API
        const versionsUrl = `${this.modrinthBase}/project/${mod.id}/version`;
        const params = {
            game_versions: JSON.stringify([mcVersion]),
        };
        if (loader !== 'vanilla' && loader !== 'custom') {
            params.loaders = JSON.stringify([loader.toLowerCase()]);
        }
        const verRes = await axios_1.default.get(versionsUrl, {
            params,
            headers: { 'User-Agent': 'VortexClient/1.0.0' },
            timeout: 10000,
        });
        const versions = verRes.data;
        if (!versions || versions.length === 0) {
            throw new Error(`No compatible version found for ${mod.name} on ${loader} ${mcVersion}`);
        }
        const targetVer = versions[0];
        const primaryFile = targetVer.files.find((f) => f.primary) || targetVer.files[0];
        if (!primaryFile) {
            throw new Error(`No download file found for mod ${mod.name}`);
        }
        const destPath = path_1.default.join(modsDir, primaryFile.filename);
        this.logger.log('download', `Downloading mod file: ${primaryFile.url} -> ${destPath}`);
        const fileRes = await axios_1.default.get(primaryFile.url, { responseType: 'arraybuffer' });
        fs_1.default.writeFileSync(destPath, Buffer.from(fileRes.data));
        // Save to DB
        const modId = `mod_inst_${Date.now()}`;
        this.db.run(`INSERT OR REPLACE INTO mods (id, profile_id, slug, name, description, categories, loaders, game_versions, icon_url, filename, is_enabled, version_string, file_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`, [
            modId,
            profileId,
            mod.slug,
            mod.name,
            mod.description,
            JSON.stringify(mod.categories),
            JSON.stringify(mod.loaders),
            JSON.stringify(mod.gameVersions),
            mod.iconUrl || null,
            primaryFile.filename,
            targetVer.version_number,
            destPath
        ]);
        this.logger.log('launcher', `Successfully installed mod ${mod.name} (${primaryFile.filename})`);
    }
    /**
     * Toggles a mod between enabled (.jar) and disabled (.jar.disabled)
     */
    toggleMod(gameDir, filename) {
        const modsDir = path_1.default.join(gameDir, 'mods');
        const isCurrentlyDisabled = filename.endsWith('.jar.disabled');
        const sourcePath = path_1.default.join(modsDir, filename);
        const newFilename = isCurrentlyDisabled
            ? filename.replace(/\.disabled$/, '')
            : `${filename}.disabled`;
        const targetPath = path_1.default.join(modsDir, newFilename);
        if (fs_1.default.existsSync(sourcePath)) {
            fs_1.default.renameSync(sourcePath, targetPath);
            this.db.run('UPDATE mods SET filename = ?, is_enabled = ? WHERE filename = ?', [newFilename, isCurrentlyDisabled ? 1 : 0, filename]);
            this.logger.log('launcher', `Toggled mod: ${filename} -> ${newFilename}`);
            return isCurrentlyDisabled; // If it was disabled, it is now enabled (true); if it was enabled, it is now disabled (false)
        }
        return false;
    }
    /**
     * Remove a mod from filesystem and database
     */
    removeMod(gameDir, filename) {
        const modsDir = path_1.default.join(gameDir, 'mods');
        const filePath = path_1.default.join(modsDir, filename);
        if (fs_1.default.existsSync(filePath)) {
            fs_1.default.unlinkSync(filePath);
        }
        this.db.run('DELETE FROM mods WHERE filename = ?', [filename]);
        this.logger.log('launcher', `Removed mod file: ${filename}`);
    }
    /**
     * Import custom jar file into profile
     */
    importLocalMod(gameDir, sourceJarPath, profileId) {
        if (!fs_1.default.existsSync(sourceJarPath)) {
            throw new Error('Selected jar file does not exist');
        }
        const modsDir = path_1.default.join(gameDir, 'mods');
        fs_1.default.mkdirSync(modsDir, { recursive: true });
        const filename = path_1.default.basename(sourceJarPath);
        const dest = path_1.default.join(modsDir, filename);
        fs_1.default.copyFileSync(sourceJarPath, dest);
        const cleanName = filename.replace(/\.jar$/, '');
        this.db.run(`INSERT INTO mods (id, profile_id, slug, name, description, categories, loaders, game_versions, filename, is_enabled, file_path)
       VALUES (?, ?, ?, ?, 'Imported local jar mod', '["custom"]', '["custom"]', '["1.21.x"]', ?, 1, ?)`, [`mod_imp_${Date.now()}`, profileId, cleanName.toLowerCase(), cleanName, filename, dest]);
        this.logger.log('launcher', `Imported local mod: ${filename}`);
    }
    /**
     * Search and manage Resource Packs
     */
    async searchResourcePacks(query = '') {
        try {
            const res = await axios_1.default.get(`${this.modrinthBase}/search`, {
                params: {
                    query: query.trim(),
                    limit: 20,
                    facets: JSON.stringify([['project_type:resourcepack']]),
                },
                headers: { 'User-Agent': 'VortexClient/1.0.0' },
                timeout: 8000,
            });
            return (res.data.hits || []).map((hit) => ({
                id: hit.project_id,
                name: hit.title,
                description: hit.description,
                iconUrl: hit.icon_url,
                author: hit.author,
                filename: `${hit.slug}.zip`,
                isEnabled: false,
                gameVersions: hit.versions || [],
                sizeBytes: 0,
            }));
        }
        catch {
            return [
                { id: 'rp_faith', name: 'Faithful 32x', description: 'Classic high-resolution faithful Minecraft textures.', author: 'FaithfulTeam', filename: 'Faithful-32x.zip', isEnabled: true, gameVersions: ['1.21.x'], sizeBytes: 15000000, iconUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=100' },
                { id: 'rp_bare', name: 'Bare Bones', description: 'Replicates the clean aesthetic of official Minecraft trailers.', author: 'RobotPantaloons', filename: 'BareBones.zip', isEnabled: false, gameVersions: ['1.21.x'], sizeBytes: 8000000, iconUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=100' },
            ];
        }
    }
    getInstalledResourcePacks(gameDir) {
        const rpDir = path_1.default.join(gameDir, 'resourcepacks');
        if (!fs_1.default.existsSync(rpDir)) {
            fs_1.default.mkdirSync(rpDir, { recursive: true });
            return [];
        }
        const files = fs_1.default.readdirSync(rpDir).filter(f => f.endsWith('.zip'));
        return files.map(f => {
            const stat = fs_1.default.statSync(path_1.default.join(rpDir, f));
            return {
                id: `rp_${f}`,
                name: f.replace(/\.zip$/, ''),
                description: 'Local Resource Pack',
                filename: f,
                isEnabled: true,
                gameVersions: ['1.21.x'],
                sizeBytes: stat.size,
            };
        });
    }
    /**
     * Search and manage Shaders
     */
    async searchShaders(query = '') {
        try {
            const res = await axios_1.default.get(`${this.modrinthBase}/search`, {
                params: {
                    query: query.trim(),
                    limit: 20,
                    facets: JSON.stringify([['project_type:shader']]),
                },
                headers: { 'User-Agent': 'VortexClient/1.0.0' },
                timeout: 8000,
            });
            return (res.data.hits || []).map((hit) => ({
                id: hit.project_id,
                name: hit.title,
                description: hit.description,
                iconUrl: hit.icon_url,
                author: hit.author,
                filename: `${hit.slug}.zip`,
                isEnabled: false,
                sizeBytes: 0,
            }));
        }
        catch {
            return [
                { id: 'sh_bsl', name: 'BSL Shaders', description: 'Warm lighting, realistic water, volumetric clouds, and ambient occlusion.', author: 'CaptTatsu', filename: 'BSL_v8.2.zip', isEnabled: true, sizeBytes: 1200000, iconUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=100' },
                { id: 'sh_complementary', name: 'Complementary Reimagined', description: 'Exceptional performance, pristine shadows, and customizable visual effects.', author: 'EminGT', filename: 'ComplementaryReimagined.zip', isEnabled: false, sizeBytes: 1800000, iconUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=100' },
            ];
        }
    }
    getInstalledShaders(gameDir) {
        const spDir = path_1.default.join(gameDir, 'shaderpacks');
        if (!fs_1.default.existsSync(spDir)) {
            fs_1.default.mkdirSync(spDir, { recursive: true });
            return [];
        }
        const files = fs_1.default.readdirSync(spDir).filter(f => f.endsWith('.zip'));
        return files.map(f => {
            const stat = fs_1.default.statSync(path_1.default.join(spDir, f));
            return {
                id: `sh_${f}`,
                name: f.replace(/\.zip$/, ''),
                description: 'Local Shader Pack',
                filename: f,
                isEnabled: true,
                sizeBytes: stat.size,
            };
        });
    }
    getCachedFallbackMods() {
        return [
            {
                id: 'AANobbMI',
                slug: 'sodium',
                name: 'Sodium',
                description: 'Modern rendering engine for Minecraft that greatly improves frame rates and reduces stutter.',
                categories: ['optimization'],
                loaders: ['fabric', 'neoforge'],
                gameVersions: ['1.21.4', '1.21.1', '1.20.4'],
                iconUrl: 'https://cdn.modrinth.com/data/AANobbMI/icon.png',
                downloads: 42100000,
                author: 'jellysquid3',
            },
            {
                id: 'gvQqBUqZ',
                slug: 'lithium',
                name: 'Lithium',
                description: 'Physics, mob AI, and world-gen optimizations that significantly increase server and single-player tick rates.',
                categories: ['optimization'],
                loaders: ['fabric', 'neoforge', 'quilt'],
                gameVersions: ['1.21.4', '1.21.1', '1.20.4'],
                iconUrl: 'https://cdn.modrinth.com/data/gvQqBUqZ/icon.png',
                downloads: 31500000,
                author: 'jellysquid3',
            },
            {
                id: 'P7dR8mSH',
                slug: 'fabric-api',
                name: 'Fabric API',
                description: 'Essential library for mod compatibility across Fabric and Quilt modded environments.',
                categories: ['library'],
                loaders: ['fabric', 'quilt'],
                gameVersions: ['1.21.4', '1.21.1', '1.20.4'],
                iconUrl: 'https://cdn.modrinth.com/data/P7dR8mSH/icon.png',
                downloads: 98000000,
                author: 'modmuss50',
            },
            {
                id: 'mOgUt4GM',
                slug: 'modmenu',
                name: 'Mod Menu',
                description: 'Adds an in-game mod list screen to view and configure installed mods.',
                categories: ['utility'],
                loaders: ['fabric', 'quilt'],
                gameVersions: ['1.21.4', '1.21.1'],
                iconUrl: 'https://cdn.modrinth.com/data/mOgUt4GM/icon.png',
                downloads: 48000000,
                author: 'Prospector',
            },
            {
                id: 'fQEb0iXm',
                slug: 'iris',
                name: 'Iris Shaders',
                description: 'Modern shaders mod for Minecraft compatible with existing OptiFine shaderpacks.',
                categories: ['optimization', 'shaders'],
                loaders: ['fabric', 'neoforge'],
                gameVersions: ['1.21.4', '1.21.1', '1.20.4'],
                iconUrl: 'https://cdn.modrinth.com/data/fQEb0iXm/icon.png',
                downloads: 38000000,
                author: 'coderbot',
            }
        ];
    }
}
exports.ModService = ModService;
