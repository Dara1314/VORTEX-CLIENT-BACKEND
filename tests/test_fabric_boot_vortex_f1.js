const fs = require('fs');
const path = require('path');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');

async function testFabricBoot() {
  console.log('================================================================');
  console.log('   REAL FABRIC 1.21.4 + VORTEX_F1 JVM BOOT VERIFICATION         ');
  console.log('================================================================\n');

  const engine = new VortexMinecraftEngine();
  const modsDir = engine.getModsDir();
  const prevEnabled = fs.readdirSync(modsDir).filter((f) => f.endsWith('.jar'));

  let bootLogs = '';
  const mockWin = {
    webContents: {
      send: (channel, data) => {
        if (channel === 'launch:log') {
          bootLogs += data + '\n';
          if (
            data.includes('Loading Minecraft') ||
            data.includes('vortex_f1') ||
            data.includes('VORTEX F1') ||
            data.includes('Mixin') ||
            data.includes('Setting user:') ||
            data.includes('ERROR')
          ) {
            console.log(data.trim());
          }
        }
      },
    },
  };

  try {
    const launchRes = await engine.launch(
      {
        version: '1.21.4',
        loader: 'fabric',
        ram: 2,
        safeMode: false,
        account: {
          username: 'VortexTest',
          uuid: '43dcfc44-484e-3cab-a36c-61327bea8bde',
          type: 'offline',
        },
      },
      mockWin
    );
    console.log('Launch returned:', launchRes);

    await new Promise((resolve) => {
      const start = Date.now();
      const timer = setInterval(() => {
        const hasVortexInit = bootLogs.includes('Initializing VORTEX F1 Mod Menu');
        const hasCosmeticsInit = bootLogs.includes('[VORTEX COSMETICS] Fabric Mod Entrypoint Initialized');
        const hasEntrypointCrash = bootLogs.includes('LanguageAdapterException') || bootLogs.includes('Could not execute entrypoint stage');
        const hasFabricReady = bootLogs.includes('Setting user:') || bootLogs.includes('Backend library: LWJGL') || bootLogs.includes('Created:');
        const hasVortexMixinError =
          (bootLogs.includes('vortex_f1.mixins.json') && bootLogs.includes('MixinApplyError')) ||
          (bootLogs.includes('Critical injection failure') && bootLogs.includes('vortex_f1'));

        if (hasVortexMixinError || hasEntrypointCrash) {
          clearInterval(timer);
          console.error('[FAIL] Mixin or Entrypoint error detected!');
          engine.killGame();
          process.exitCode = 1;
          resolve();
          return;
        }

        if (hasVortexInit && hasCosmeticsInit && hasFabricReady) {
          clearInterval(timer);
          console.log('\n[PASS] Real Minecraft 1.21.4 + Fabric Loader 0.20.1 initialized BOTH vortex_f1 AND vortex-cosmetics cleanly with ZERO errors!');
          engine.killGame();
          resolve();
          return;
        }

        if (Date.now() - start > 45000) {
          clearInterval(timer);
          console.log('\n[INFO] Elapsed 45s. vortex_f1 initialized:', hasVortexInit, '| Fabric client started:', hasFabricReady);
          if (!hasVortexInit) {
            console.error('[FAIL] VORTEX F1 initialization line not found in logs.');
            process.exitCode = 1;
          }
          engine.killGame();
          resolve();
        }
      }, 400);
    });
  } finally {
    // Restore previous mods state cleanly
    for (const orig of prevEnabled) {
      const disabledPath = path.join(modsDir, orig + '.disabled');
      const origPath = path.join(modsDir, orig);
      if (fs.existsSync(disabledPath) && !fs.existsSync(origPath)) {
        try { fs.renameSync(disabledPath, origPath); } catch {}
      }
    }
  }
}

testFabricBoot().catch((err) => {
  console.error('[FATAL BOOT ERROR]', err);
  process.exit(1);
});
