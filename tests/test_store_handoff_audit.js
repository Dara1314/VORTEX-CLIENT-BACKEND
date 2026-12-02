const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

const { DatabaseService } = require('../electron/database/db');
const { LogService } = require('../electron/services/logService');
const { CapeService } = require('../electron/services/capeService');
const { StoreService } = require('../electron/services/storeService');
const { CutLuyPaymentService: PaymentService } = require('../electron/services/cutluyPaymentService');
const { AuthService } = require('../electron/services/authService');
const { createPaymentServer } = require('../electron/server');

async function runStoreHandoffAudit() {
  console.log('====================================================');
  console.log('   VORTEX CLIENT STORE — CONCRETE HANDOFF AUDIT     ');
  console.log('====================================================\n');

  const results = [];
  function record(section, item, pass, details = '') {
    results.push({ section, item, pass, details });
    const mark = pass ? '✓ PASS' : '✗ FAIL';
    console.log(`[${mark}] ${section.padEnd(22)} | ${item.padEnd(42)} ${details ? `(${details})` : ''}`);
  }

  // 1. Initialize clean DB instance & services
  const logger = new LogService();
  const db = new DatabaseService();
  await db.init();
  const auth = new AuthService(db, logger);
  const capes = new CapeService(db, logger);
  const store = new StoreService(db, logger);
  const payments = new PaymentService(db, logger);

  // SECTION B: Database Schema & Integrity Checks
  try {
    const products = db.query('SELECT COUNT(*) as cnt FROM products');
    const categories = db.query('SELECT COUNT(*) as cnt FROM product_categories');
    const userProducts = db.query('SELECT COUNT(*) as cnt FROM user_products');
    const purchases = db.query('SELECT COUNT(*) as cnt FROM product_purchases');
    const wallets = db.query('SELECT COUNT(*) as cnt FROM coin_wallets');
    const transactions = db.query('SELECT COUNT(*) as cnt FROM coin_transactions');
    const paymentRecords = db.query('SELECT COUNT(*) as cnt FROM payments');
    const capesCount = db.query('SELECT COUNT(*) as cnt FROM capes');

    record('Database Schema', 'Products & Categories Tables', products[0].cnt >= 0 && categories[0].cnt >= 0, `Products: ${products[0].cnt}, Categories: ${categories[0].cnt}`);
    record('Database Schema', 'Purchases & Ownership Tables', purchases[0].cnt >= 0 && userProducts[0].cnt >= 0, `Purchases: ${purchases[0].cnt}, Owned: ${userProducts[0].cnt}`);
    record('Database Schema', 'Coin Wallets & Transactions', wallets[0].cnt >= 0 && transactions[0].cnt >= 0, `Wallets: ${wallets[0].cnt}, Txs: ${transactions[0].cnt}`);
    record('Database Schema', 'Payments & Capes Tables', paymentRecords[0].cnt >= 0 && capesCount[0].cnt >= 0, `Payments: ${paymentRecords[0].cnt}, Capes: ${capesCount[0].cnt}`);
  } catch (err) {
    record('Database Schema', 'Database Tables Verification', false, err.message);
  }

  // SECTION D: Coin System Atomic Operations & Constraints
  let regRes;
  let testUserId;
  let testProduct;
  let p1;

  try {
    // Register user
    regRes = await auth.register('HandoffAuditor_' + Date.now(), 'audit_' + Date.now() + '@vortex.net', 'Password123!');
    testUserId = regRes.user.id;
    
    // Seed wallet balance: 100,000 coins
    const now = new Date().toISOString();
    db.run('UPDATE coin_wallets SET balance = 100000, total_deposited = 100000, updated_at = ? WHERE user_id = ?', [now, testUserId]);
    db.run('UPDATE coin_balances SET balance = 100000, updated_at = ? WHERE user_id = ?', [now, testUserId]);
    db.run('UPDATE users SET coin_balance = 100000 WHERE id = ?', [testUserId]);

    let wallet = store.getWallet(testUserId);
    record('Coin System', 'Wallet Balance Initialization', wallet.balance === 100000, `Balance: ${wallet.balance}`);

    // Create a product for test
    testProduct = store.adminCreateProduct({
      slug: 'test-item-audit-' + Date.now(),
      name: 'Audit Energy Sword',
      description: 'Exclusive handoff test cosmetic item',
      category: 'weapons',
      priceCoins: 25000,
      stock: 10,
      isFeatured: 1,
      isLimited: 1,
    });
    record('Admin Store', 'Product Creation API', !!testProduct?.id, `ID: ${testProduct?.id}`);

    // Purchase #1: 25,000 -> Expected: 75,000
    p1 = await store.purchaseProduct(testUserId, testProduct.id, 'idemp-1-' + Date.now());
    wallet = store.getWallet(testUserId);
    record('Coin System', 'Purchase #1 (25,000 coins)', wallet.balance === 75000 && p1.purchaseId, `New Balance: ${wallet.balance}`);

    // Test duplicate ownership prevention (same user cannot re-purchase owned product)
    let dupFailed = false;
    try {
      await store.purchaseProduct(testUserId, testProduct.id, 'idemp-dup-' + Date.now());
    } catch (err) {
      dupFailed = err.message.includes('already own');
    }
    record('Coin System', 'Duplicate Ownership Prevention', dupFailed, 'Rejected re-purchase of owned item');

    // Test negative balance prevention
    const expensiveProduct = store.adminCreateProduct({
      slug: 'expensive-audit-' + Date.now(),
      name: 'Super Titanium Armor',
      category: 'armor',
      priceCoins: 200000, // costs 200k, user only has 75k
    });
    let negFailed = false;
    try {
      await store.purchaseProduct(testUserId, expensiveProduct.id, 'idemp-neg-' + Date.now());
    } catch (err) {
      negFailed = err.message.includes('Insufficient');
    }
    wallet = store.getWallet(testUserId);
    record('Coin System', 'Negative Balance Impossible', negFailed && wallet.balance === 75000, `Balance kept at: ${wallet.balance}`);

    // Inventory Verification
    const inventory = store.getUserInventory(testUserId);
    record('Inventory System', 'User Inventory Entitlement', inventory.length === 1 && inventory[0].id === testProduct.id, `Items: ${inventory.length}`);

    // Equip & Unequip
    const equipRes = store.equipInventoryItem(testUserId, inventory[0].id);
    record('Inventory System', 'Equip Inventory Item', equipRes.success && equipRes.equippedId === inventory[0].id, `Equipped Item ID: ${inventory[0].id}`);

    const unequipRes = store.unequipInventoryItem(testUserId, inventory[0].id);
    record('Inventory System', 'Unequip Inventory Item', unequipRes.success && !unequipRes.isEquipped, 'Successfully unequipped');

    // Refund
    const refundRes = store.adminRefundPurchase('usr_admin_001', p1.purchaseId);
    wallet = store.getWallet(testUserId);
    record('Admin Store', 'Admin Refund & Balance Reversal', refundRes.success && wallet.balance === 100000, `Restored Balance: ${wallet.balance}`);
  } catch (err) {
    record('Coin/Inventory/Admin', 'Handoff Cycle Operations', false, err.message);
  }

  // SECTION C: HTTP Server Endpoints Verification
  const app = createPaymentServer(db, logger, payments, auth, capes, store);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(4098, resolve));

  async function request(method, pathUrl, headers = {}, body = null) {
    return new Promise((resolve, reject) => {
      const opts = {
        hostname: '127.0.0.1',
        port: 4098,
        path: pathUrl,
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
      };
      const req = http.request(opts, (res) => {
        let data = '';
        res.on('data', (c) => data += c);
        res.on('end', () => {
          let parsed;
          try { parsed = JSON.parse(data); } catch { parsed = data; }
          resolve({ status: res.statusCode, body: parsed, raw: data });
        });
      });
      req.on('error', reject);
      if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
      req.end();
    });
  }

  try {
    // Generate auth token for test user
    const loginRes = await auth.login(regRes.user.username, 'Password123!');
    const token = loginRes.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // GET /api/store/products
    const r1 = await request('GET', '/api/store/products');
    const productsCount = r1.body.products?.length || r1.body.data?.length || (Array.isArray(r1.body) ? r1.body.length : 0);
    record('REST Endpoints', 'GET /api/store/products', r1.status === 200 && productsCount > 0, `Count: ${productsCount}`);

    // GET /api/store/categories
    const r2 = await request('GET', '/api/store/categories');
    record('REST Endpoints', 'GET /api/store/categories', r2.status === 200 && Array.isArray(r2.body.data), `Categories: ${r2.body.data?.length}`);

    // GET /api/store/wallet
    const r3 = await request('GET', '/api/store/wallet', authHeaders);
    record('REST Endpoints', 'GET /api/store/wallet', r3.status === 200 && r3.body.data?.wallet?.balance === 100000, `Balance: ${r3.body.data?.wallet?.balance}`);

    // GET /api/store/inventory
    const r4 = await request('GET', '/api/store/inventory', authHeaders);
    record('REST Endpoints', 'GET /api/store/inventory', r4.status === 200 && Array.isArray(r4.body.data), `Inventory: ${r4.body.data?.length}`);

    // POST /api/store/topup with valid package 'pkg_starter'
    const r5 = await request('POST', '/api/store/topup', authHeaders, { packageId: 'pkg_starter' });
    const orderData = r5.body.data;
    const createdOrderId = orderData?.order_id || orderData?.orderId;
    record('REST Endpoints', 'POST /api/store/topup (Order Create)', r5.status === 201 && !!createdOrderId, `Order: ${createdOrderId}`);

    // GET /api/store/payments/:id
    const r6 = await request('GET', `/api/store/payments/${createdOrderId}`);
    record('REST Endpoints', 'GET /api/store/payments/:id', r6.status === 200 && (r6.body.data?.order_id === createdOrderId || r6.body.data?.orderId === createdOrderId), `Status: ${r6.body.data?.status}`);

    // GET /api/cosmetics/me/equipped
    const r7 = await request('GET', '/api/cosmetics/me/equipped', authHeaders);
    record('REST Endpoints', 'GET /api/cosmetics/me/equipped', r7.status === 200, `Equipped Cape: ${r7.body.data ? r7.body.data.name : 'None'}`);

    // GET /api/minecraft/cape
    const r8 = await request('GET', `/api/minecraft/cape?username=${encodeURIComponent(regRes.user.username)}`);
    record('REST Endpoints', 'GET /api/minecraft/cape', r8.status === 200, `Cape Enabled: ${r8.body.enabled}`);

    // Admin endpoints authorization test with normal user (must be 403)
    const r9 = await request('GET', '/api/admin/store/products', authHeaders);
    record('Security & Auth', 'Admin Route Non-Admin Access (403)', r9.status === 403, `Status: ${r9.status}`);

    // Admin endpoints with admin user
    const adminLogin = await auth.login('VortexAdmin', 'Admin123!');
    const adminHeaders = { Authorization: `Bearer ${adminLogin.token}` };
    const r10 = await request('GET', '/api/admin/store/products', adminHeaders);
    record('Security & Auth', 'Admin Route Authorized Access', r10.status === 200 && Array.isArray(r10.body.data), `Admin Products: ${r10.body.data?.length}`);

    // SECTION E: Webhook Signature Verification with CutLuy format (t=TIMESTAMP,v1=SIGNATURE)
    const fakeRawBody = JSON.stringify({
      id: 'evt_audit_' + Date.now(),
      type: 'payment.completed',
      data: {
        payment: {
          id: orderData.payment_id,
          reference_id: createdOrderId,
          amount: parseFloat(orderData.amount),
          currency: orderData.currency,
          status: 'paid'
        }
      }
    });

    const webhookSecret = process.env.CUTLUY_WEBHOOK_SECRET || 'vortex_cutluy_webhook_secret_2026';
    const timestampSec = Math.floor(Date.now() / 1000);
    const signatureHash = crypto.createHmac('sha256', webhookSecret).update(`${timestampSec}.${fakeRawBody}`).digest('hex');
    const headerValue = `t=${timestampSec},v1=${signatureHash}`;

    const r11 = await request('POST', '/api/store/payments/webhook', { 'x-cutluy-signature': headerValue }, fakeRawBody);
    record('KHQR & Webhook', 'POST /api/store/payments/webhook (HMAC Auth)', r11.status === 200, `Result: ${JSON.stringify(r11.body)}`);

    // Verify coins credited from webhook
    const updatedWallet = store.getWallet(testUserId);
    record('KHQR & Webhook', 'Payment Credited to Coin Wallet', updatedWallet.balance === 105000, `New Balance: ${updatedWallet.balance}`);

    // Invalid webhook signature test (must fail)
    const r12 = await request('POST', '/api/store/payments/webhook', { 'x-cutluy-signature': `t=${timestampSec},v1=invalid_sig_here` }, fakeRawBody);
    record('Security & Auth', 'Invalid Webhook Signature Rejection', r12.status === 400, `Status: ${r12.status}`);
  } catch (err) {
    record('REST/Security', 'HTTP API Verification', false, err.message);
  } finally {
    server.close();
  }

  // Summary
  console.log('\n====================================================');
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`TOTAL AUDIT CHECKS: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log(`AUDIT RESULT: ${failed === 0 ? 'ALL CRITICAL HANDOFF ITEMS PASSED' : 'FAILURES DETECTED'}`);
  console.log('====================================================');

  return failed === 0;
}

runStoreHandoffAudit().then(success => {
  process.exit(success ? 0 : 1);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
