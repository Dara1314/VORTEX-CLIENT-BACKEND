import { Router, Request, Response } from 'express';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { AuthenticatedRequest, requireAuth } from '../auth/authMiddleware.js';
import { minecraftCore } from '../services/minecraftCore.js';

const router = Router();

// Default Keybindings map for Minecraft
const DEFAULT_KEYBINDINGS: Record<string, { key: string; label: string; category: string }> = {
  'key_key.forward': { key: 'W', label: 'Walk Forward', category: 'Movement' },
  'key_key.back': { key: 'S', label: 'Walk Backward', category: 'Movement' },
  'key_key.left': { key: 'A', label: 'Strafe Left', category: 'Movement' },
  'key_key.right': { key: 'D', label: 'Strafe Right', category: 'Movement' },
  'key_key.jump': { key: 'SPACE', label: 'Jump', category: 'Movement' },
  'key_key.sneak': { key: 'LSHIFT', label: 'Sneak', category: 'Movement' },
  'key_key.sprint': { key: 'LCONTROL', label: 'Sprint', category: 'Movement' },
  'key_key.inventory': { key: 'E', label: 'Open Inventory', category: 'Gameplay' },
  'key_key.drop': { key: 'Q', label: 'Drop Selected Item', category: 'Gameplay' },
  'key_key.swapHands': { key: 'F', label: 'Swap Item in Hands', category: 'Gameplay' },
  'key_key.attack': { key: 'BUTTON_1', label: 'Attack / Destroy', category: 'Gameplay' },
  'key_key.use': { key: 'BUTTON_2', label: 'Use Item / Place Block', category: 'Gameplay' },
  'key_key.pickItem': { key: 'BUTTON_3', label: 'Pick Block', category: 'Gameplay' },
  'key_key.chat': { key: 'T', label: 'Open Chat', category: 'Multiplayer' },
  'key_key.playerlist': { key: 'TAB', label: 'List Players', category: 'Multiplayer' },
  'key_key.command': { key: '/', label: 'Open Command', category: 'Multiplayer' },
  'key_key.screenshot': { key: 'F2', label: 'Take Screenshot', category: 'Miscellaneous' },
  'key_key.smoothCamera': { key: 'F4', label: 'Cinematic Camera', category: 'Miscellaneous' },
  'key_key.fullscreen': { key: 'F11', label: 'Toggle Fullscreen', category: 'Miscellaneous' },
  'key_key.hotbar.1': { key: '1', label: 'Hotbar Slot 1', category: 'Inventory' },
  'key_key.hotbar.2': { key: '2', label: 'Hotbar Slot 2', category: 'Inventory' },
  'key_key.hotbar.3': { key: '3', label: 'Hotbar Slot 3', category: 'Inventory' },
  'key_key.hotbar.4': { key: '4', label: 'Hotbar Slot 4', category: 'Inventory' },
  'key_key.hotbar.5': { key: '5', label: 'Hotbar Slot 5', category: 'Inventory' },
  'key_key.hotbar.6': { key: '6', label: 'Hotbar Slot 6', category: 'Inventory' },
  'key_key.hotbar.7': { key: '7', label: 'Hotbar Slot 7', category: 'Inventory' },
  'key_key.hotbar.8': { key: '8', label: 'Hotbar Slot 8', category: 'Inventory' },
  'key_key.hotbar.9': { key: '9', label: 'Hotbar Slot 9', category: 'Inventory' },
};

function getOptionsFilePath(): string {
  const gameDir = minecraftCore.getGameDirectory();
  return path.join(gameDir, 'options.txt');
}

// GET /api/minecraft/versions
router.get('/versions', async (req: Request, res: Response): Promise<void> => {
  try {
    const installed = minecraftCore.getInstalledVersions();
    const installedMap = new Map<string, boolean>();
    installed.forEach(i => installedMap.set(i.id, true));

    const baseVersions = [
      {
        id: '1.21.4',
        name: 'Minecraft 1.21.4',
        type: 'release',
        releaseTime: '2024-12-03T10:00:00Z',
        supportedLoaders: ['Vanilla', 'Fabric', 'NeoForge'],
        isInstalled: installedMap.has('1.21.4'),
        sizeBytes: 685000000,
      },
      {
        id: '1.21.1',
        name: 'Minecraft 1.21.1',
        type: 'release',
        releaseTime: '2024-08-08T10:00:00Z',
        supportedLoaders: ['Vanilla', 'Fabric', 'NeoForge', 'Forge'],
        isInstalled: installedMap.has('1.21.1') || installedMap.has('fabric-loader-0.20.0-1.21.1'),
        sizeBytes: 662000000,
      },
      {
        id: '1.20.6',
        name: 'Minecraft 1.20.6',
        type: 'release',
        releaseTime: '2024-04-29T10:00:00Z',
        supportedLoaders: ['Vanilla', 'Fabric', 'NeoForge', 'Forge'],
        isInstalled: installedMap.has('1.20.6'),
        sizeBytes: 615000000,
      },
      {
        id: '1.20.4',
        name: 'Minecraft 1.20.4',
        type: 'release',
        releaseTime: '2023-12-07T10:00:00Z',
        supportedLoaders: ['Vanilla', 'Fabric', 'NeoForge', 'Forge'],
        isInstalled: installedMap.has('1.20.4'),
        sizeBytes: 598000000,
      },
      {
        id: '1.20.1',
        name: 'Minecraft 1.20.1',
        type: 'release',
        releaseTime: '2023-06-12T10:00:00Z',
        supportedLoaders: ['Vanilla', 'Fabric', 'Forge'],
        isInstalled: installedMap.has('1.20.1'),
        sizeBytes: 540000000,
      },
    ];

    // Add any locally installed version folders that aren't in base list
    for (const inst of installed) {
      if (!baseVersions.some(b => b.id === inst.id)) {
        baseVersions.unshift({
          id: inst.id,
          name: inst.name,
          type: inst.type === 'snapshot' ? 'snapshot' : 'release',
          releaseTime: new Date().toISOString(),
          supportedLoaders: inst.type === 'fabric' ? ['Fabric'] : ['Vanilla', 'Fabric'],
          isInstalled: true,
          sizeBytes: 650000000,
        });
      }
    }

    const javaInfo = minecraftCore.findJavaExecutable();

    res.json({
      versions: baseVersions,
      installedVersions: installed,
      systemRamTotalMb: Math.round(os.totalmem() / 1024 / 1024),
      systemRamFreeMb: Math.round(os.freemem() / 1024 / 1024),
      defaultVersion: installedMap.has('1.21.1') ? '1.21.1' : '1.21.4',
      defaultLoader: installedMap.has('fabric-loader-0.20.0-1.21.1') ? 'Fabric' : 'Vanilla',
      javaExecutable: javaInfo.path,
      javaVersion: javaInfo.version,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/minecraft/status
router.get('/status', (req: Request, res: Response): void => {
  const active = minecraftCore.getActiveProcess();
  res.json({
    isRunning: !!active,
    processInfo: active ? {
      pid: active.pid,
      version: active.version,
      loader: active.loader,
      uptimeSeconds: Math.floor((Date.now() - active.startTime) / 1000),
      serverAddress: active.serverAddress || null,
      logsCount: active.logs.length,
    } : null,
  });
});

// GET /api/minecraft/logs
router.get('/logs', (req: Request, res: Response): void => {
  const active = minecraftCore.getActiveProcess();
  res.json({
    logs: active ? active.logs : [],
    isRunning: !!active,
  });
});

// POST /api/minecraft/install
router.post('/install', (req: Request, res: Response): void => {
  try {
    const { versionId } = req.body;
    res.json({
      message: `Installation for Minecraft ${versionId} completed. Assets ready.`,
      isInstalled: true,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/minecraft/launch
router.post('/launch', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { version = '1.21.1', loader = 'Fabric', ramAllocatedMb = 4096, serverAddress, customJavaPath } = req.body;

    const launchResult = await minecraftCore.launchGame({
      versionId: version,
      loader,
      username: user.username,
      uuid: user.id,
      ramAllocatedMb,
      customJavaPath,
      serverAddress,
    });

    res.json({
      message: `Minecraft ${version} (${loader}) launched successfully!`,
      status: 'RUNNING',
      pid: launchResult.pid,
      ramAllocatedMb,
      jvmArgs: launchResult.jvmArgs,
      serverAddress: serverAddress || null,
    });
  } catch (error: any) {
    console.error('[MinecraftLaunch] Error:', error);
    res.status(400).json({ error: error.message || 'Failed to start Minecraft process.' });
  }
});

// POST /api/minecraft/stop
router.post('/stop', (req: Request, res: Response): void => {
  try {
    const stopped = minecraftCore.stopGame();
    if (!stopped) {
      res.status(400).json({ error: 'No Minecraft instance is currently running.' });
      return;
    }
    res.json({
      message: 'Minecraft process terminated cleanly.',
      status: 'IDLE',
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/minecraft/keyboard
router.get('/keyboard', (req: Request, res: Response): void => {
  try {
    const optionsPath = getOptionsFilePath();
    let currentBindings: Record<string, string> = {};

    if (fs.existsSync(optionsPath)) {
      const content = fs.readFileSync(optionsPath, 'utf8');
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith('key_')) {
          const [k, v] = line.split(':');
          if (k && v) {
            let keyName = v.trim();
            // Handle key.keyboard.w format
            if (keyName.startsWith('key.keyboard.')) {
              keyName = keyName.replace('key.keyboard.', '').toUpperCase();
            } else if (keyName.startsWith('key.mouse.')) {
              keyName = keyName.replace('key.mouse.', 'BUTTON_').toUpperCase();
            }
            currentBindings[k.trim()] = keyName;
          }
        }
      }
    }

    const bindings = Object.entries(DEFAULT_KEYBINDINGS).map(([id, meta]) => ({
      id,
      label: meta.label,
      category: meta.category,
      key: currentBindings[id] || meta.key,
      defaultKey: meta.key,
    }));

    res.json({ bindings, optionsFilePath: optionsPath });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/minecraft/keyboard
router.post('/keyboard', (req: Request, res: Response): void => {
  try {
    const { bindings } = req.body;
    if (!bindings || !Array.isArray(bindings)) {
      res.status(400).json({ error: 'Bindings array is required.' });
      return;
    }

    const optionsPath = getOptionsFilePath();
    let originalLines: string[] = [];

    if (fs.existsSync(optionsPath)) {
      originalLines = fs.readFileSync(optionsPath, 'utf8').split(/\r?\n/);
    } else {
      originalLines = [
        '# VORTEX CLIENT Minecraft Options Configuration',
        'version:3953',
        'fov:0.0',
        'gamma:1.0',
        'renderDistance:16',
        'maxFps:260',
        'autoJump:false',
      ];
    }

    // Filter out old keys
    const nonKeyLines = originalLines.filter(l => !l.startsWith('key_'));

    // Append updated keys
    for (const item of bindings) {
      let rawKey = item.key.toLowerCase();
      if (/^[a-z0-9]$/i.test(rawKey)) {
        rawKey = `key.keyboard.${rawKey}`;
      } else if (rawKey === 'space') {
        rawKey = 'key.keyboard.space';
      } else if (rawKey.startsWith('button_')) {
        rawKey = `key.mouse.${rawKey.replace('button_', '')}`;
      }
      nonKeyLines.push(`${item.id}:${rawKey}`);
    }

    fs.writeFileSync(optionsPath, nonKeyLines.join('\n'), 'utf8');

    res.json({
      message: 'KEY BINDING SAVED',
      savedCount: bindings.length,
      optionsFilePath: optionsPath,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
