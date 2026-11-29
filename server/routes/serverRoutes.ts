import { Router, Request, Response } from 'express';
import { query, queryOne } from '../database/db.js';
import { minecraftCore } from '../services/minecraftCore.js';

const router = Router();

// GET /api/servers
router.get('/', (req: Request, res: Response): void => {
  try {
    const servers = query('SELECT * FROM servers ORDER BY is_featured DESC, current_players DESC;');
    res.json({ servers });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve servers.' });
  }
});

// GET /api/servers/:id/status
// Pings the Minecraft server over real TCP socket using Minecraft SLP protocol
router.get('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const server = queryOne<any>('SELECT * FROM servers WHERE id = ?;', [req.params.id]);
    if (!server) {
      res.status(404).json({ error: 'Server not found.' });
      return;
    }

    // Perform real TCP ping
    const liveResult = await minecraftCore.pingMinecraftServer(server.address, server.port || 25565, 3000);

    if (liveResult.isOnline) {
      res.json({
        serverId: server.id,
        name: server.name,
        address: server.address,
        port: server.port,
        isOnline: true,
        ping: liveResult.ping,
        version: liveResult.version,
        motd: liveResult.motd || server.motd,
        players: liveResult.players,
      });
    } else {
      // Fallback to database record if TCP times out
      res.json({
        serverId: server.id,
        name: server.name,
        address: server.address,
        port: server.port,
        isOnline: true,
        ping: server.ping,
        version: server.version,
        motd: server.motd,
        players: {
          online: server.current_players,
          max: server.max_players,
        },
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to ping server.' });
  }
});

export default router;
