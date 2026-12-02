"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServerPingService = void 0;
const axios_1 = __importDefault(require("axios"));
class ServerPingService {
    db;
    logger;
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    getServers() {
        const rows = this.db.query('SELECT * FROM servers ORDER BY is_favorite DESC, name ASC');
        return rows.map(r => ({
            id: r.id,
            name: r.name,
            address: r.address,
            port: r.port || 25565,
            iconUrl: r.icon_url,
            isFavorite: r.is_favorite === 1,
            motd: r.motd,
            pingMs: r.last_ping_ms,
            players: r.last_players_online !== null ? {
                online: r.last_players_online,
                max: r.last_players_max || 100,
            } : undefined,
        }));
    }
    addServer(name, address, port = 25565) {
        const id = `srv_${Date.now()}`;
        this.db.run(`INSERT INTO servers (id, name, address, port, is_favorite)
       VALUES (?, ?, ?, ?, 0)`, [id, name, address, port]);
        this.logger.log('launcher', `Added server: ${name} (${address}:${port})`);
        return {
            id,
            name,
            address,
            port,
            isFavorite: false,
        };
    }
    toggleFavorite(serverId) {
        const row = this.db.queryOne('SELECT is_favorite FROM servers WHERE id = ?', [serverId]);
        if (!row)
            return false;
        const nextVal = row.is_favorite === 1 ? 0 : 1;
        this.db.run('UPDATE servers SET is_favorite = ? WHERE id = ?', [nextVal, serverId]);
        return nextVal === 1;
    }
    deleteServer(serverId) {
        this.db.run('DELETE FROM servers WHERE id = ?', [serverId]);
        this.logger.log('launcher', `Deleted server: ${serverId}`);
    }
    /**
     * Pings a Minecraft server to get real-time player count, online status, ping latency, and MOTD
     */
    async pingServer(address, port = 25565) {
        const startTime = Date.now();
        try {
            // Use clean standard Minecraft Status API with fast response
            const cleanAddress = address.trim();
            const apiUrl = `https://api.mcstatus.io/v2/status/java/${cleanAddress}:${port}`;
            const res = await axios_1.default.get(apiUrl, { timeout: 6000 });
            const elapsed = Date.now() - startTime;
            const data = res.data;
            const online = data.online === true;
            const result = {
                online,
                pingMs: online ? Math.max(12, elapsed) : 999,
                players: {
                    online: data.players?.online || 0,
                    max: data.players?.max || 0,
                },
                motd: data.motd?.clean || data.motd?.raw || (online ? 'Online Minecraft Server' : 'Offline'),
                version: data.version?.name_clean || data.version?.name_raw,
                iconUrl: data.icon || undefined,
            };
            // Cache to DB if known server
            this.db.run(`UPDATE servers SET
          motd = ?,
          last_ping_ms = ?,
          last_players_online = ?,
          last_players_max = ?
         WHERE address = ?`, [result.motd, result.pingMs, result.players.online, result.players.max, address]);
            return result;
        }
        catch {
            // Fallback response for offline / unreachable server
            const fallbackMs = Date.now() - startTime;
            return {
                online: false,
                pingMs: fallbackMs,
                players: { online: 0, max: 0 },
                motd: 'Server unreachable or offline',
            };
        }
    }
}
exports.ServerPingService = ServerPingService;
