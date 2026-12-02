const path = require('path');
const fs = require('fs');

async function testStoreBackend() {
  console.log('====================================================');
  console.log('  TESTING VORTEX STORE BACKEND & DATABASE SUITE     ');
  console.log('====================================================\n');

  const { DatabaseService } = require('../dist-electron/database/db');
  const { StoreService } = require('../dist-electron/services/storeService');
  const { LogService } = require('../dist-electron/services/logService');

  const testDbPath = path.join(__dirname, 'test_store.db');
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  const db = new DatabaseService(testDbPath);
  await db.init();
  const logger = new LogService();
  const store = new StoreService(db, logger);

  console.log('✓ Database initialized with tables & default seed data.');

  // Test 1: Categories
  const categories = store.getCategories();
  console.log(`[Test 1] Loaded ${categories.length} store categories:`, categories.map(c => c.slug).join(', '));
  if (categories.length < 8) throw new Error('Expected at least 8 product categories');

  // Test 2: Product Catalog & Filtering
  const allProds = store.getProducts({ category: 'all', page: 1, limit: 100 });
  console.log(`[Test 2] Total catalog products: ${allProds.total}`);
  if (allProds.total < 10) throw new Error('Expected at least 10 seeded products');

  const capes = store.getProducts({ category: 'capes', limit: 10 });
  console.log(`✓ Capes category returned ${capes.products.length} products (e.g. "${capes.products[0]?.name}")`);

  const searchRes = store.getProducts({ search: 'Dragon', limit: 10 });
  console.log(`✓ Search "Dragon" returned ${searchRes.products.length} matching products.`);
  if (searchRes.products.length === 0) throw new Error('Search failed to find Dragon items');

  const sortPriceAsc = store.getProducts({ sort: 'price_asc', limit: 5 });
  console.log(`✓ Sort price_asc lowest price: ${sortPriceAsc.products[0]?.priceCoins} coins`);

  // Test 3: Setup User & Wallet for Purchase Test
  const testUserId = 'usr_buyer_999';
  const now = new Date().toISOString();
  db.run(`INSERT INTO users (id, username, email, password_hash, role, coin_balance, created_at, updated_at)
          VALUES (?, 'TestBuyer', 'buyer@vortexclient.net', 'hash', 'user', 100000, ?, ?)`, [testUserId, now, now]);
  db.run(`INSERT INTO coin_balances (user_id, balance, updated_at) VALUES (?, 100000, ?)`, [testUserId, now]);
  db.run(`INSERT INTO coin_wallets (id, user_id, balance, locked_balance, total_deposited, total_spent, currency, created_at, updated_at)
          VALUES (?, ?, 100000, 0, 100000, 0, 'COIN', ?, ?)`, ['wallet_' + testUserId, testUserId, now, now]);

  console.log(`\n[Test 3] Created test buyer "${testUserId}" with balance: 100,000 coins.`);

  // Test 4: Purchase Item (Server-Authoritative)
  const targetProduct = store.getProductById('prod_cape_vortex_dragon');
  console.log(`[Test 4] Purchasing "${targetProduct.name}" (Price: ${targetProduct.priceCoins} coins)...`);

  const idempotencyKey = 'req_idempotent_' + Date.now();
  const purchaseRes = await store.purchaseProduct(testUserId, targetProduct.id, idempotencyKey);
  console.log(`✓ Purchase SUCCESS! Order: ${purchaseRes.orderId}, New Balance: ${purchaseRes.newBalance} coins.`);
  if (purchaseRes.newBalance !== 100000 - targetProduct.priceCoins) {
    throw new Error('Balance deduction mismatch!');
  }

  // Test 5: Idempotency Protection (Submitting same key returns previous result without charging)
  console.log('[Test 5] Testing idempotency key replay...');
  const replayRes = await store.purchaseProduct(testUserId, targetProduct.id, idempotencyKey);
  if (!replayRes.isDuplicate) throw new Error('Replay should return isDuplicate: true');
  if (replayRes.newBalance !== purchaseRes.newBalance) throw new Error('Replay should not deduct coins again!');
  console.log('✓ Idempotency protected: Duplicate request returned previous purchase without charging twice.');

  // Test 6: Duplicate Ownership Protection (Different idempotency key, same product)
  console.log('[Test 6] Testing duplicate ownership rejection...');
  try {
    await store.purchaseProduct(testUserId, targetProduct.id, 'new_req_key');
    throw new Error('Should have thrown duplicate ownership error!');
  } catch (err) {
    if (!err.message.includes('already own')) throw err;
    console.log(`✓ Duplicate ownership successfully rejected: "${err.message}"`);
  }

  // Test 7: Insufficient Balance Check
  console.log('[Test 7] Testing insufficient balance rejection...');
  // Drain user balance to 100 coins
  db.run('UPDATE coin_balances SET balance = 100 WHERE user_id = ?', [testUserId]);
  try {
    await store.purchaseProduct(testUserId, 'prod_cape_jing_hoy');
    throw new Error('Should have rejected due to insufficient coins!');
  } catch (err) {
    if (!err.message.includes('Insufficient')) throw err;
    console.log(`✓ Insufficient balance successfully rejected: "${err.message}"`);
  }
  // Restore balance
  db.run('UPDATE coin_balances SET balance = 75000 WHERE user_id = ?', [testUserId]);

  // Test 8: Inventory & Equip
  console.log('\n[Test 8] Testing Inventory and Equip System...');
  const inventory = store.getUserInventory(testUserId);
  console.log(`✓ User inventory contains ${inventory.length} items:`, inventory.map(i => i.name).join(', '));
  if (inventory.length === 0) throw new Error('Inventory should contain purchased item');

  const equipRes = store.equipInventoryItem(testUserId, targetProduct.id);
  console.log(`✓ Equip SUCCESS for item "${equipRes.equippedId}".`);
  const equippedCape = db.queryOne('SELECT * FROM equipped_capes WHERE user_id = ?', [testUserId]);
  if (!equippedCape || equippedCape.cape_id !== targetProduct.id) {
    throw new Error('equipped_capes table was not updated!');
  }
  console.log('✓ Cape verified active in equipped_capes table.');

  // Test 9: Unequip
  store.unequipInventoryItem(testUserId, targetProduct.id);
  const unequippedCape = db.queryOne('SELECT * FROM equipped_capes WHERE user_id = ?', [testUserId]);
  if (unequippedCape) throw new Error('Item should be removed from equipped_capes after unequip');
  console.log('✓ Unequip SUCCESS: item removed from active equipped state.');

  // Test 10: Admin Refund Flow
  console.log('\n[Test 10] Testing Admin Refund Flow...');
  const balanceBeforeRefund = store.getCoinBalance(testUserId);
  const refundRes = store.adminRefundPurchase('usr_admin_001', purchaseRes.purchaseId);
  console.log(`✓ Refund processed: ${refundRes.refundedAmount} coins refunded to ${testUserId}. New balance: ${refundRes.newBalance}`);
  if (refundRes.newBalance !== balanceBeforeRefund + targetProduct.priceCoins) {
    throw new Error('Refund amount mismatch!');
  }
  const inventoryAfterRefund = store.getUserInventory(testUserId);
  if (inventoryAfterRefund.some(i => i.id === targetProduct.id)) {
    throw new Error('Product should no longer be active in inventory after refund!');
  }
  console.log('✓ Ownership revoked and coins restored successfully.');

  // Cleanup test DB
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  console.log('\n====================================================');
  console.log('  ALL STORE BACKEND & DATABASE TESTS PASSED (10/10) ');
  console.log('====================================================\n');
}

testStoreBackend().catch(err => {
  console.error('Store backend test failed:', err);
  process.exit(1);
});
