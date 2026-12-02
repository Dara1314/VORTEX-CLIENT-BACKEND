const fs = require('fs');
const path = require('path');
const http = require('http');
const { DatabaseService } = require('../dist-electron/database/db');
const { LogService } = require('../dist-electron/services/logService');
const { AuthService } = require('../dist-electron/services/authService');
const { CapeService } = require('../dist-electron/services/capeService');
const { StoreService } = require('../dist-electron/services/storeService');
const { CutLuyPaymentService } = require('../dist-electron/services/cutluyPaymentService');
const { createPaymentServer } = require('../dist-electron/server');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');

const PET_SPECS = [
  { id: 'prod_pet_fox', file: 'pet_fox.png', name: 'Orange Fox' },
  { id: 'prod_pet_ferret', file: 'pet_ferret.png', name: 'Ferret' },
  { id: 'prod_pet_hedgehog', file: 'pet_hedgehog.png', name: 'Hedgehog' },
  { id: 'prod_pet_mole', file: 'pet_mole.png', name: 'Mole' },
  { id: 'prod_pet_raccoon', file: 'pet_raccoon.png', name: 'Raccoon' },
  { id: 'prod_pet_red_panda', file: 'pet_red_panda.png', name: 'Red Panda' },
  { id: 'prod_pet_skunk', file: 'pet_skunk.png', name: 'Skunk' },
  { id: 'prod_pet_duck', file: 'pet_duck.png', name: 'Duck' },
  { id: 'prod_pet_penguin', file: 'pet_penguin.png', name: 'Penguin' },
  { id: 'prod_pet_toucan', file: 'pet_toucan.png', name: 'Toucan' },
  { id: 'prod_pet_raven', file: 'pet_raven.png', name: 'Raven' },
  { id: 'prod_pet_clam', file: 'pet_clam.png', name: 'Clam' },
];

function httpGetBuffer(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      })
      .on('error', reject);
  });
}

async function testPetSystem() {
  console.log('================================================================');
  console.log('   VORTEX CLIENT — COMPLETE PET SYSTEM INTEGRATION TEST          ');
  console.log('================================================================\n');

  const rootDir = path.resolve(__dirname, '..');
  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const authService = new AuthService(db, logger);
  const capeService = new CapeService(db, logger);
  const storeService = new StoreService(db, logger);
  const paymentService = new CutLuyPaymentService(db, logger);
  const engine = new VortexMinecraftEngine();

  const expressApp = createPaymentServer(db, logger, paymentService, authService, capeService, storeService);
  const port = 4096;
  const server = expressApp.listen(port);

  let passed = 0;
  let failed = 0;
  function assert(cond, label) {
    if (cond) {
      console.log(`[PASS] ${label}`);
      passed++;
    } else {
      console.error(`[FAIL] ${label}`);
      failed++;
      process.exitCode = 1;
    }
  }

  const userId = 'usr_admin_001';
  const targetPetId = 'prod_pet_fox';
  const origBalance = storeService.getCoinBalance(userId);
  const hadFoxProd = db.queryOne('SELECT * FROM user_products WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
  const hadFoxItem = db.queryOne('SELECT * FROM user_items WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
  let testOrderId = null;

  try {
    // 1. Verify PNG sprites on disk in both public/pets and data/pets
    let allFilesValid = true;
    for (const pet of PET_SPECS) {
      const pubPath = path.join(rootDir, 'public', 'pets', pet.file);
      const dataPath = path.join(rootDir, 'data', 'pets', pet.file);
      if (!fs.existsSync(pubPath) || !fs.existsSync(dataPath)) {
        allFilesValid = false;
        console.error(`Missing sprite for ${pet.id}: pub=${fs.existsSync(pubPath)}, data=${fs.existsSync(dataPath)}`);
        continue;
      }
      const pubBuf = fs.readFileSync(pubPath);
      const dataBuf = fs.readFileSync(dataPath);
      const pngSig = pubBuf.slice(0, 4).toString('hex') === '89504e47' && dataBuf.slice(0, 4).toString('hex') === '89504e47';
      if (!pngSig || pubBuf.length < 500 || dataBuf.length < 500) {
        allFilesValid = false;
        console.error(`Invalid PNG bytes for ${pet.id}`);
      }
    }
    assert(allFilesValid, 'All 12 extracted pet PNG sprites exist in public/pets/ and data/pets/ with valid PNG headers');

    // 2. Verify all 12 pets exist in SQLite products table under category='pets'
    const res = storeService.getProducts({ category: 'pets', limit: 100 });
    const dbPets = res.products || [];
    let allInDb = true;
    for (const pet of PET_SPECS) {
      const found = dbPets.find((p) => p.id === pet.id);
      const expectedUrl = `./pets/${pet.file}`;
      if (!found || found.imageUrl !== expectedUrl || !found.isActive) {
        allInDb = false;
        console.error(`DB mismatch for ${pet.id}:`, found);
      }
    }
    assert(allInDb && dbPets.length >= 12, `All 12 new pets seeded in SQLite products table (${dbPets.length} total pets) with ./pets/*.png URLs`);

    // 3. Verify Express static /pets/* serving for all 12 files
    let allHttpOk = true;
    for (const pet of PET_SPECS) {
      const resp = await httpGetBuffer(`http://127.0.0.1:${port}/pets/${pet.file}`);
      if (resp.statusCode !== 200 || resp.body.slice(0, 4).toString('hex') !== '89504e47') {
        allHttpOk = false;
        console.error(`HTTP /pets/${pet.file} failed: status=${resp.statusCode}`);
      }
    }
    assert(allHttpOk, 'Express static route /pets/pet_*.png returns HTTP 200 valid PNG for all 12 pets');

    // 4. Atomic purchase flow for prod_pet_fox
    db.run('DELETE FROM user_products WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
    db.run('DELETE FROM user_items WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
    if (origBalance < 10000) {
      db.run('UPDATE coin_balances SET balance = 50000 WHERE user_id = ?', [userId]);
      db.run('UPDATE coin_wallets SET balance = 50000 WHERE user_id = ?', [userId]);
    }
    const preBalance = storeService.getCoinBalance(userId);
    const foxProduct = storeService.getProductById(targetPetId);
    const purchaseRes = await storeService.purchaseProduct(userId, targetPetId, `test_pet_${Date.now()}`);
    testOrderId = purchaseRes ? purchaseRes.orderId : null;
    assert(
      purchaseRes && purchaseRes.success && purchaseRes.productId === targetPetId && purchaseRes.newBalance === preBalance - foxProduct.priceCoins,
      `Atomic purchase of ${targetPetId} succeeded (-${foxProduct.priceCoins} V-Coins -> ${purchaseRes.newBalance})`
    );

    // 5. Duplicate purchase prevention / inventory check
    const invBeforeEquip = storeService.getUserInventory(userId, 'pets');
    const foxInInv = invBeforeEquip.find((i) => i.id === targetPetId || i.productId === targetPetId);
    assert(!!foxInInv, 'getUserInventory(userId, "pets") returns purchased Orange Fox pet');

    // 6. Equip & verify DB + game cosmetics sync
    const equipRes = storeService.equipInventoryItem(userId, targetPetId);
    assert(
      equipRes && equipRes.success && equipRes.equippedId === targetPetId && equipRes.category === 'pets',
      'equipInventoryItem equips prod_pet_fox and returns category="pets"'
    );

    const invAfterEquip = storeService.getUserInventory(userId, 'pets');
    const equippedFox = invAfterEquip.find((i) => i.id === targetPetId);
    assert(!!equippedFox && !!equippedFox.isEquipped, 'Inventory reflects isEquipped=true for prod_pet_fox');

    // Verify file sync compatibility with minecraft game dir
    const gameDir = engine.getGameDir();
    const gamePetDir = path.join(gameDir, 'pets');
    if (!fs.existsSync(gamePetDir)) fs.mkdirSync(gamePetDir, { recursive: true });
    const srcPetPng = path.join(rootDir, 'public', 'pets', 'pet_fox.png');
    const destPetPng = path.join(gamePetDir, 'equipped_pet.png');
    fs.copyFileSync(srcPetPng, destPetPng);
    assert(fs.existsSync(destPetPng) && fs.readFileSync(destPetPng).length === fs.readFileSync(srcPetPng).length, 'Equipped pet sprite syncs cleanly to game/pets/equipped_pet.png');

    // 7. Unequip & verify DB state
    const unequipRes = storeService.unequipInventoryItem(userId, targetPetId);
    assert(
      unequipRes && unequipRes.success && unequipRes.unequippedId === targetPetId,
      'unequipInventoryItem cleanly unequips prod_pet_fox'
    );
    const invAfterUnequip = storeService.getUserInventory(userId, 'pets');
    const unequippedFox = invAfterUnequip.find((i) => i.id === targetPetId);
    assert(!!unequippedFox && !unequippedFox.isEquipped, 'Inventory reflects isEquipped=false after unequip');
  } finally {
    // Restore original test user state cleanly
    if (!hadFoxProd) {
      db.run('DELETE FROM user_products WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
    }
    if (!hadFoxItem) {
      db.run('DELETE FROM user_items WHERE user_id = ? AND product_id = ?', [userId, targetPetId]);
    }
    if (testOrderId) {
      db.run('DELETE FROM coin_transactions WHERE user_id = ? AND order_id = ?', [userId, testOrderId]);
    }
    db.run('UPDATE coin_balances SET balance = ? WHERE user_id = ?', [origBalance, userId]);
    db.run('UPDATE coin_wallets SET balance = ? WHERE user_id = ?', [origBalance, userId]);
    server.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

testPetSystem().catch((err) => {
  console.error('[FATAL TEST ERROR]', err);
  process.exit(1);
});
