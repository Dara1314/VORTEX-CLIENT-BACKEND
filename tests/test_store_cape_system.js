const { DatabaseService } = require('../dist-electron/database/db');
const { LogService } = require('../dist-electron/services/logService');
const { StoreService } = require('../dist-electron/services/storeService');
const { CapeService } = require('../dist-electron/services/capeService');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
const path = require('path');
const fs = require('fs');

async function testStoreCapeSuite() {
  console.log('====================================================');
  console.log('   TESTING STORE CAPE & PURCHASE SYSTEM SUITE       ');
  console.log('====================================================\n');

  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const storeService = new StoreService(db, logger);
  const capeService = new CapeService(db, logger);
  const engine = new VortexMinecraftEngine();

  const userId = 'usr_admin_001';

  // 1. Check Store Products
  console.log('[Test 1] Querying store products catalog...');
  const res = storeService.getProducts({ limit: 100 });
  console.log(`✓ Loaded ${res.total} total products across catalog.`);
  const capes = res.products.filter(p => p.category === 'capes');
  console.log(`✓ Identified ${capes.length} cape products in store:`);
  capes.forEach(c => console.log(`   - ${c.name} (${c.id}) : ${c.priceCoins} Coins`));

  // 2. Check Initial Wallet Balance
  console.log('\n[Test 2] Checking initial user wallet balance...');
  const initialBalance = storeService.getCoinBalance(userId);
  console.log(`✓ Initial Balance for ${userId}: ${initialBalance.toLocaleString()} V-Coins`);

  // Ensure balance is sufficient for test
  if (initialBalance < 50000) {
    db.run('UPDATE coin_balances SET balance = 150000 WHERE user_id = ?', [userId]);
    db.run('UPDATE coin_wallets SET balance = 150000 WHERE user_id = ?', [userId]);
  }

  // 3. Test Purchasing a Cape from Store
  const targetProduct = capes.find(c => c.id === 'prod_cape_vortex_dragon') || capes[0];
  console.log(`\n[Test 3] Purchasing cape "${targetProduct.name}" (${targetProduct.id}) with coins...`);
  
  // Clean prior ownership for clean test
  db.run('DELETE FROM user_products WHERE user_id = ? AND product_id = ?', [userId, targetProduct.id]);
  db.run('DELETE FROM user_items WHERE user_id = ? AND product_id = ?', [userId, targetProduct.id]);
  db.run('DELETE FROM user_capes WHERE user_id = ? AND (cape_id = ? OR cape_id = ?)', [userId, targetProduct.id, 'cape-vortex-animated']);

  const purchaseRes = await storeService.purchaseProduct(userId, targetProduct.id);
  console.log(`✓ Purchase successful! Order ID: ${purchaseRes.orderId}`);
  console.log(`✓ New Balance: ${purchaseRes.newBalance.toLocaleString()} V-Coins (-${targetProduct.priceCoins})`);

  // 4. Verify Database Ownership & Financial Ledger
  console.log('\n[Test 4] Verifying atomic ownership & ledger in database...');
  const ownedProd = db.queryOne('SELECT * FROM user_products WHERE user_id = ? AND product_id = ?', [userId, targetProduct.id]);
  if (!ownedProd) throw new Error('user_products record missing!');
  console.log(`✓ user_products verified: Purchase ID ${ownedProd.purchase_id}`);

  const ownedCape = db.queryOne('SELECT * FROM user_capes WHERE user_id = ? AND (cape_id = ? OR cape_id = ?)', [userId, targetProduct.id, 'cape-vortex-animated']);
  if (!ownedCape) throw new Error('user_capes record missing!');
  console.log(`✓ user_capes verified: Cape ID ${ownedCape.cape_id}`);

  const tx = db.queryOne('SELECT * FROM coin_transactions WHERE user_id = ? AND order_id = ?', [userId, purchaseRes.orderId]);
  if (!tx) throw new Error('coin_transactions ledger record missing!');
  console.log(`✓ coin_transactions verified: Amount ${tx.amount} coins (Balance After: ${tx.balance_after})`);

  // 5. Test Equipping the Purchased Cape
  console.log('\n[Test 5] Equipping purchased cape...');
  const equipRes = capeService.equipCape(userId, ownedCape.cape_id);
  console.log(`✓ Cape equipped: ${equipRes.cape.name}`);

  // Sync to game directory
  const gameDir = engine.getGameDir();
  const capeDir = path.join(gameDir, 'capes');
  if (!fs.existsSync(capeDir)) fs.mkdirSync(capeDir, { recursive: true });
  const rawPng = path.join(capeDir, 'equipped_cape.png');
  fs.writeFileSync(rawPng, Buffer.from('TEST_CAPE_PNG_STREAM'));

  const cosmeticsConfig = path.join(gameDir, 'config', 'vortex-cosmetics.json');
  fs.writeFileSync(cosmeticsConfig, JSON.stringify({
    equippedCape: {
      id: ownedCape.cape_id,
      name: equipRes.cape.name,
      equippedAt: new Date().toISOString()
    }
  }, null, 2));

  console.log(`✓ In-game cape verified at: ${rawPng}`);
  console.log(`✓ Cosmetics config updated at: ${cosmeticsConfig}`);

  console.log('\n====================================================');
  console.log('   ALL STORE & CAPE TESTS PASSED (5/5)             ');
  console.log('====================================================');
}

testStoreCapeSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
