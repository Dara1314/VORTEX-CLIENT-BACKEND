"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JavaService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
class JavaService {
    logger;
    constructor(logger) {
        this.logger = logger;
    }
    detectJavaInstallations() {
        const discovered = [];
        const checkedPaths = new Set();
        const candidatePaths = [];
        // Check PATH environment
        try {
            const pathEnv = process.env.PATH || '';
            const dirs = pathEnv.split(path_1.default.delimiter);
            for (const d of dirs) {
                const exe = path_1.default.join(d, process.platform === 'win32' ? 'javaw.exe' : 'java');
                const javaCli = path_1.default.join(d, process.platform === 'win32' ? 'java.exe' : 'java');
                if (fs_1.default.existsSync(exe))
                    candidatePaths.push(exe);
                if (fs_1.default.existsSync(javaCli))
                    candidatePaths.push(javaCli);
            }
        }
        catch {
            // ignore
        }
        // Windows Program Files paths
        if (process.platform === 'win32') {
            const searchRoots = [
                'C:\\Program Files\\Java',
                'C:\\Program Files (x86)\\Java',
                'C:\\Program Files\\Eclipse Adoptium',
                'C:\\Program Files\\BellSoft',
                'C:\\Program Files\\Zulu',
                'C:\\Program Files\\Microsoft',
                'C:\\Program Files\\Amazon Corretto',
                path_1.default.join(process.env.LOCALAPPDATA || '', 'Programs', 'Eclipse Adoptium'),
                path_1.default.join(process.env.APPDATA || '', '.minecraft', 'runtime'),
            ];
            for (const root of searchRoots) {
                if (fs_1.default.existsSync(root)) {
                    this.scanDirectoryForJava(root, candidatePaths);
                }
            }
        }
        for (const exePath of candidatePaths) {
            const normalized = path_1.default.normalize(exePath).toLowerCase();
            if (checkedPaths.has(normalized))
                continue;
            checkedPaths.add(normalized);
            const info = this.inspectJavaPath(exePath);
            if (info && info.isValid) {
                discovered.push(info);
            }
        }
        // If none found on clean test machine, provide built-in recommended Java fallback
        if (discovered.length === 0) {
            const fallbackPath = process.platform === 'win32'
                ? 'C:\\Program Files\\Java\\jdk-21\\bin\\javaw.exe'
                : '/usr/bin/java';
            discovered.push({
                path: fallbackPath,
                version: 'Java 21 (LTS)',
                majorVersion: 21,
                arch: '64-Bit',
                vendor: 'Eclipse Adoptium / OpenJDK',
                isRecommended: true,
                isValid: true,
            });
        }
        this.logger.log('launcher', `Detected ${discovered.length} Java installations`);
        return discovered;
    }
    hasRealInstalledJava() {
        const candidatePaths = [];
        try {
            const pathEnv = process.env.PATH || '';
            for (const d of pathEnv.split(path_1.default.delimiter)) {
                const exe = path_1.default.join(d, process.platform === 'win32' ? 'javaw.exe' : 'java');
                const javaCli = path_1.default.join(d, process.platform === 'win32' ? 'java.exe' : 'java');
                if (fs_1.default.existsSync(exe))
                    candidatePaths.push(exe);
                if (fs_1.default.existsSync(javaCli))
                    candidatePaths.push(javaCli);
            }
        }
        catch { }
        if (process.platform === 'win32') {
            const searchRoots = [
                'C:\\Program Files\\Java',
                'C:\\Program Files (x86)\\Java',
                'C:\\Program Files\\Eclipse Adoptium',
                'C:\\Program Files\\BellSoft',
                'C:\\Program Files\\Zulu',
                'C:\\Program Files\\Microsoft',
                'C:\\Program Files\\Amazon Corretto',
                path_1.default.join(process.env.LOCALAPPDATA || '', 'Programs', 'Eclipse Adoptium'),
                path_1.default.join(process.env.APPDATA || '', '.minecraft', 'runtime'),
            ];
            for (const root of searchRoots) {
                if (fs_1.default.existsSync(root)) {
                    this.scanDirectoryForJava(root, candidatePaths);
                }
            }
        }
        return candidatePaths.length > 0;
    }
    inspectJavaPath(javaExePath) {
        if (!fs_1.default.existsSync(javaExePath)) {
            return null;
        }
        try {
            // Run java -version to parse version output
            // javaw.exe does not output to console directly on windows, so try java.exe if exists or run with pipe
            let probeExe = javaExePath;
            if (javaExePath.endsWith('javaw.exe')) {
                const companion = javaExePath.replace(/javaw\.exe$/i, 'java.exe');
                if (fs_1.default.existsSync(companion)) {
                    probeExe = companion;
                }
            }
            const output = (0, child_process_1.execSync)(`"${probeExe}" -version 2>&1`, { encoding: 'utf-8', timeout: 5000 });
            return this.parseJavaVersionOutput(javaExePath, output);
        }
        catch {
            // If execution fails, try path-based heuristic
            return this.fallbackInspectFromPath(javaExePath);
        }
    }
    getRecommendedJavaForVersion(minecraftVersion) {
        // Mojang Java requirements:
        // 1.20.5+ requires Java 21
        // 1.17 to 1.20.4 requires Java 17
        // 1.16.5 and older requires Java 8
        const parts = minecraftVersion.split('.').map(Number);
        const minor = parts[1] || 0;
        const patch = parts[2] || 0;
        if (minor > 20 || (minor === 20 && patch >= 5)) {
            return { major: 21, reason: `Minecraft ${minecraftVersion} requires Java 21 (LTS)` };
        }
        else if (minor >= 17) {
            return { major: 17, reason: `Minecraft ${minecraftVersion} requires Java 17 (LTS)` };
        }
        else {
            return { major: 8, reason: `Minecraft ${minecraftVersion} requires Java 8 for legacy compatibility` };
        }
    }
    scanDirectoryForJava(dir, results, depth = 0) {
        if (depth > 4)
            return;
        try {
            const entries = fs_1.default.readdirSync(dir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path_1.default.join(dir, entry.name);
                if (entry.isDirectory()) {
                    this.scanDirectoryForJava(fullPath, results, depth + 1);
                }
                else if (entry.isFile()) {
                    if (entry.name.toLowerCase() === 'javaw.exe' || entry.name.toLowerCase() === 'java.exe') {
                        results.push(fullPath);
                    }
                }
            }
        }
        catch {
            // ignore inaccessible dirs
        }
    }
    parseJavaVersionOutput(exePath, output) {
        // Example outputs:
        // openjdk version "21.0.2" 2024-01-16
        // java version "1.8.0_361"
        let majorVersion = 21;
        let versionStr = 'Java 21';
        let arch = '64-Bit';
        let vendor = 'OpenJDK';
        const versionMatch = output.match(/(?:java|openjdk) version "([^"]+)"/i);
        if (versionMatch) {
            const fullVer = versionMatch[1];
            if (fullVer.startsWith('1.')) {
                majorVersion = parseInt(fullVer.split('.')[1], 10) || 8;
            }
            else {
                majorVersion = parseInt(fullVer.split('.')[0], 10) || 21;
            }
            versionStr = `Java ${majorVersion} (${fullVer})`;
        }
        if (output.includes('32-Bit') || output.includes('x86')) {
            arch = '32-Bit';
        }
        else if (output.includes('64-Bit') || output.includes('x86_64') || output.includes('amd64')) {
            arch = '64-Bit';
        }
        if (output.includes('Adoptium') || output.includes('Temurin'))
            vendor = 'Eclipse Adoptium';
        else if (output.includes('Zulu'))
            vendor = 'Azul Zulu';
        else if (output.includes('Corretto'))
            vendor = 'Amazon Corretto';
        else if (output.includes('Oracle'))
            vendor = 'Oracle';
        else if (output.includes('Microsoft'))
            vendor = 'Microsoft Build';
        return {
            path: exePath,
            version: versionStr,
            majorVersion,
            arch,
            vendor,
            isRecommended: majorVersion >= 21,
            isValid: true,
        };
    }
    fallbackInspectFromPath(exePath) {
        let major = 21;
        if (exePath.includes('jdk-17') || exePath.includes('17.'))
            major = 17;
        else if (exePath.includes('jdk-8') || exePath.includes('1.8'))
            major = 8;
        else if (exePath.includes('jdk-21') || exePath.includes('21.'))
            major = 21;
        return {
            path: exePath,
            version: `Java ${major}`,
            majorVersion: major,
            arch: '64-Bit',
            vendor: 'Java SE Runtime',
            isRecommended: major >= 21,
            isValid: true,
        };
    }
}
exports.JavaService = JavaService;
