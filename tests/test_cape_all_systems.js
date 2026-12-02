const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { DatabaseService } = require('../dist-electron/database/db');
const { LogService } = require('../dist-electron/services/logService');
const { CapeService } = require('../dist-electron/services/capeService');
const { StoreService } = require('../dist-electron/services/storeService');
const { AuthService } = require('../dist-electron/services/authService');
const { CutLuyPaymentService } = require('../dist-electron/services/cutluyPaymentService');
const { createPaymentServer } = require('../dist-electron/server');

async function testCapeAllSystems() {
  console.log('================================================================');
  console.log('   VORTEX CLIENT — COMPLETE CAPE SYSTEM INTEGRATION AUDIT        ');
  console.log('================================================================\n');

  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const authService = new AuthService(db, logger);
  const capeService = new CapeService(db, logger);
  const storeService = new StoreService(db, logger);
  const paymentService = new CutLuyPaymentService(db, logger);

  const expressApp = createPaymentServer(db, logger, paymentService, authService, capeService, storeService);
  const server = expressApp.listen(4092);

  let passed = 0;
  let total = 14;
  function assert(cond, label) {
    if (cond) {
      console.log(`[PASS] ${label}`);
      passed++;
    } else {
      console.error(`[FAIL] ${label}`);
      process.exitCode = 1;
    }
  }

  try {
    const userId = 'usr_admin_001';

    // 1. Canonical ID alias resolution
    assert(capeService.resolveCanonicalCapeId('prod_cape_cherry_blossom') === 'cape_cherry_blossom', 'Alias resolves prod_cape_cherry_blossom -> cape_cherry_blossom');
    assert(capeService.resolveCanonicalCapeId('cape-jing-hoy') === 'cape_jing_hoy', 'Alias resolves cape-jing-hoy -> cape_jing_hoy');
    assert(capeService.resolveCanonicalCapeId('cape-vortex-animated') === 'cape_vortex_founder', 'Alias resolves cape-vortex-animated -> cape_vortex_founder');

    // 2. Non-existent cape returns null (no bogus LIMIT 1 fallback)
    assert(capeService.getCapeById('nonexistent_cape_xyz') === null, 'Unknown cape ID cleanly returns null');

    // 3. All active catalog capes resolve texture files on disk cleanly
    const allCapes = capeService.getCapes({});
    const missingTex = allCapes.filter((c) => !capeService.resolveTextureFilePath(c));
    assert(allCapes.length >= 10 && missingTex.length === 0, `All ${allCapes.length} catalog capes have verified local PNG texture files`);

    // 4. Local URL normalization (no leading slash breaking file://)
    const cherry = capeService.getCapeById('cape_cherry_blossom');
    assert(cherry && cherry.textureUrl === './capes/textures/cape_cherry_blossom.png', 'Cape textureUrl normalized to ./capes/... for Electron file:// compatibility');

    // 5. Purchase -> Appears in user's cape inventory -> Equip
    db.run('UPDATE coin_balances SET balance = 100000 WHERE user_id = ?', [userId]);
    db.run('UPDATE coin_wallets SET balance = 100000 WHERE user_id = ?', [userId]);
    db.run('DELETE FROM user_products WHERE user_id = ? AND product_id = ?', [userId, 'prod_cape_cherry_blossom']);
    db.run('DELETE FROM user_items WHERE user_id = ? AND product_id = ?', [userId, 'prod_cape_cherry_blossom']);
    db.run('DELETE FROM user_capes WHERE user_id = ? AND (cape_id = ? OR cape_id = ?)', [userId, 'prod_cape_cherry_blossom', 'cape_cherry_blossom']);

    await storeService.purchaseProduct(userId, 'prod_cape_cherry_blossom');
    const myCapes = capeService.getUserCapes(userId);
    assert(myCapes.some((c) => c.id === 'cape_cherry_blossom'), 'Purchased Store Cape appears in getUserCapes inventory');

    // 6. Equip via alias (prod_cape_cherry_blossom) -> getEquippedCape resolves cleanly
    const eqRes = capeService.equipCape(userId, 'prod_cape_cherry_blossom');
    const activeEq = capeService.getEquippedCape(userId);
    assert(eqRes.success && activeEq && activeEq.id === 'cape_cherry_blossom', 'Equipping via store product alias resolves and persists equipped cape');

    // 7. REST API /api/minecraft/cape returns active cape metadata
    const mcMeta = await new Promise((resolve, reject) => {
      http.get('http://localhost:4092/api/minecraft/cape?username=Brendan', (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });
    assert(mcMeta.enabled === true && mcMeta.cape?.id === 'cape_cherry_blossom', 'GET /api/minecraft/cape returns active Cherry Blossom Cape');

    // 8. REST API /api/minecraft/cape/:username.png returns real PNG bytes (0x89 PNG magic)
    const pngBytes = await new Promise((resolve, reject) => {
      http.get('http://localhost:4092/api/minecraft/cape/Brendan.png', (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, buf: Buffer.concat(chunks) }));
      }).on('error', reject);
    });
    assert(pngBytes.status === 200 && pngBytes.buf[0] === 0x89 && pngBytes.buf[1] === 0x50, 'GET /api/minecraft/cape/:username.png serves valid PNG binary');

    // 9. Static express /capes/textures/cape_cherry_blossom.png works
    const staticStatus = await new Promise((resolve, reject) => {
      http.get('http://localhost:4092/capes/textures/cape_cherry_blossom.png', (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      }).on('error', reject);
    });
    assert(staticStatus === 200, 'Static route /capes/textures/cape_cherry_blossom.png returns HTTP 200');

    // 9b. Cosmetics cape texture endpoint serves real PNG for canonical IDs
    const cosTexStatus = await new Promise((resolve, reject) => {
      http.get('http://localhost:4092/api/cosmetics/cape/cape_cherry_blossom/texture', (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      }).on('error', reject);
    });
    assert(cosTexStatus === 200, 'GET /api/cosmetics/cape/:id/texture serves HTTP 200 PNG');

    // 10. Cape settings toggle (enableCape: false) disables Minecraft cape API
    capeService.updateCapeSettings(userId, { enableCape: false });
    const disabledMeta = await new Promise((resolve, reject) => {
      http.get('http://localhost:4092/api/minecraft/cape?username=Brendan', (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });
    assert(disabledMeta.enabled === false && disabledMeta.disabledByUser === true, 'Cape Settings enableCape=false cleanly hides in-game cape');
    capeService.updateCapeSettings(userId, { enableCape: true });

    // 11. Unequip clears equipped_capes cleanly
    capeService.unequipCape(userId);
    assert(capeService.getEquippedCape(userId) === null, 'unequipCape cleanly clears equipped cape state');

    // Re-equip default Founder Cape for clean runtime state
    capeService.equipCape(userId, 'cape_vortex_founder');

    console.log(`\nCAPE SYSTEM AUDIT SUMMARY: ${passed} / ${total} CHECKS PASSED.`);
    if (passed !== total) {
      throw new Error(`Expected ${total} passing checks, got ${passed}`);
    }
  } finally {
    server.close();
  }
}

testCapeAllSystems().catch((err) => {
  console.error(err);
  process.exit(1);
});
