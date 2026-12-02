"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const adm_zip_1 = __importDefault(require("adm-zip"));
class LogService {
    logsDir;
    logFiles;
    constructor(customLogsDir) {
        if (customLogsDir) {
            this.logsDir = customLogsDir;
        }
        else {
            const appData = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
            this.logsDir = path_1.default.join(appData, 'VortexClient', 'logs');
        }
        if (!fs_1.default.existsSync(this.logsDir)) {
            fs_1.default.mkdirSync(this.logsDir, { recursive: true });
        }
        this.logFiles = {
            launcher: path_1.default.join(this.logsDir, 'launcher.log'),
            download: path_1.default.join(this.logsDir, 'download.log'),
            minecraft: path_1.default.join(this.logsDir, 'minecraft.log'),
            auth: path_1.default.join(this.logsDir, 'auth.log'),
            error: path_1.default.join(this.logsDir, 'error.log'),
        };
        // Ensure all log files exist
        for (const file of Object.values(this.logFiles)) {
            if (!fs_1.default.existsSync(file)) {
                fs_1.default.writeFileSync(file, `=== VORTEX CLIENT LOG INITIALIZED [${new Date().toISOString()}] ===\n`, 'utf-8');
            }
        }
    }
    log(category, message, meta) {
        const timestamp = new Date().toISOString();
        let line = `[${timestamp}] [${category.toUpperCase()}] ${message}`;
        if (meta) {
            try {
                line += ` | ${typeof meta === 'object' ? JSON.stringify(meta) : meta}`;
            }
            catch {
                // ignore circular json
            }
        }
        line += '\n';
        const targetFile = this.logFiles[category];
        try {
            fs_1.default.appendFileSync(targetFile, line, 'utf-8');
            if (category === 'error') {
                fs_1.default.appendFileSync(this.logFiles.launcher, line, 'utf-8');
            }
        }
        catch (err) {
            console.error('Failed to append log:', err);
        }
    }
    getLogContent(category, maxLines = 500) {
        const file = this.logFiles[category];
        if (!fs_1.default.existsSync(file))
            return '';
        try {
            const content = fs_1.default.readFileSync(file, 'utf-8');
            const lines = content.split('\n');
            if (lines.length > maxLines) {
                return lines.slice(-maxLines).join('\n');
            }
            return content;
        }
        catch (err) {
            return `Failed to read log: ${err}`;
        }
    }
    clearLogs() {
        for (const [cat, file] of Object.entries(this.logFiles)) {
            fs_1.default.writeFileSync(file, `=== VORTEX CLIENT LOG CLEARED [${new Date().toISOString()}] ===\n`, 'utf-8');
        }
    }
    getLogsDirectory() {
        return this.logsDir;
    }
    exportDiagnosticZip(outputPath) {
        const zip = new adm_zip_1.default();
        for (const [cat, file] of Object.entries(this.logFiles)) {
            if (fs_1.default.existsSync(file)) {
                zip.addLocalFile(file);
            }
        }
        // Add system diagnostic info file
        const diagInfo = {
            app: 'VORTEX CLIENT',
            version: '1.0.0',
            os: `${process.platform} ${process.arch} ${process.release?.name || ''}`,
            nodeVersion: process.version,
            electronVersion: process.versions.electron,
            timestamp: new Date().toISOString(),
            memoryUsage: process.memoryUsage(),
        };
        zip.addFile('system_diagnostics.json', Buffer.from(JSON.stringify(diagInfo, null, 2), 'utf-8'));
        const dest = outputPath || path_1.default.join(this.logsDir, `vortex_diagnostics_${Date.now()}.zip`);
        zip.writeZip(dest);
        return dest;
    }
}
exports.LogService = LogService;
