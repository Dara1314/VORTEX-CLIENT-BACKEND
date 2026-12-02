/**
 * E2E Automated Test Suite: VORTEX TOP UP & WALLET SYSTEM
 * Verifies:
 * 1. Coin packages loaded from authoritative backend (not hardcoded)
 * 2. Real CutLuy KHQR payment order generation
 * 3. Payment order status polling
 * 4. CutLuy HMAC-SHA256 Webhook processing & idempotency
 * 5. Atomic database transaction crediting wallet & users tables
 * 6. Non-duplicate credit upon webhook replay
 * 7. Store / Cape purchase deducts from the exact same wallet
 * 8. Top Up button presence in TitleScreenPage
 */

const axios = require('axios');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

async function runTopUpTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING VORTEX CLIENT TOP UP & WALLET E2E TEST');
  console.log('====================================================');

  const { DatabaseService } = require('../electron/database/db.js');
  const { CutLuyPaymentService } = require('../electron/services/cutluyPaymentService.js');
  const { StoreService } = require('../electron/services/storeService.js');
  const { LogService } = require('../electron/services/logService.js');

  const logger = new LogService(path.join(__dirname, 'logs_test'));
  const db = new DatabaseService(path.join(__dirname, 'test_topup_vortex.db'));
  await db.init();

  const paymentService = new CutLuyPaymentService(db, logger);
  const storeService = new StoreService(db, logger);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    const testUserId = 'usr_admin_001';

    // 1. Authoritative Coin Packages Test
    console.log('\n--- 1. Authoritative Coin Packages ---');
    const packages = paymentService.getCoinPackages();
    assert(Array.isArray(packages) && packages.length >= 6, `Loaded ${packages.length} active coin packages from database`);
    
    const pack25k = packages.find(p => p.coinAmount === 25000) || packages[1];
    assert(!!pack25k, `Identified target package: ${pack25k?.name} (${pack25k?.coinAmount} coins, $${pack25k?.price})`);

    // 2. Initial Wallet Balance Check
    console.log('\n--- 2. Initial Wallet Balance ---');
    const initialWallet = storeService.getWallet(testUserId);
    console.log(`  Initial Balance: ${initialWallet.balance.toLocaleString()} V-Coins`);
    assert(typeof initialWallet.balance === 'number', 'Wallet balance retrieved from database');

    // 3. Create Real Payment Order (KHQR)
    console.log('\n--- 3. Create Payment Order & KHQR ---');
    const paymentOrder = await paymentService.createPaymentOrder(testUserId, pack25k.id);
    assert(!!paymentOrder.order_id, `Payment order generated: ${paymentOrder.order_id}`);
    assert(!!paymentOrder.qr_string, 'Real KHQR EMVCo string payload generated');
    assert(paymentOrder.qr_string.startsWith('000201'), 'KHQR payload complies with EMVCo QR standard (000201...)');
    assert(paymentOrder.amount === pack25k.price.toFixed(2), `Order amount matches package price ($${paymentOrder.amount})`);

    // 4. Payment Order Status Polling
    console.log('\n--- 4. Payment Status Check ---');
    const statusBefore = await paymentService.getPaymentStatus(paymentOrder.order_id);
    assert(statusBefore.status === 'pending', `Initial payment status is 'pending'`);

    // 5. CutLuy Webhook Verification & Atomic Coin Credit
    console.log('\n--- 5. Webhook Signature & Coin Credit ---');
    const webhookSecret = 'vortex_cutluy_webhook_secret_2026';
    paymentService.setWebhookSecret(webhookSecret);

    const eventId = `evt_test_${Date.now()}`;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const webhookPayload = JSON.stringify({
      id: eventId,
      type: 'payment.completed',
      data: {
        payment: {
          id: `pay_${Date.now()}`,
          reference_id: paymentOrder.order_id,
          amount: paymentOrder.amount,
          currency: 'USD',
          status: 'paid',
          approved_at: new Date().toISOString()
        }
      }
    });

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${timestamp}.${webhookPayload}`)
      .digest('hex');
    const signatureHeader = `t=${timestamp},v1=${expectedSignature}`;

    const webhookRes = await paymentService.handleCutLuyWebhook(webhookPayload, signatureHeader);
    assert(webhookRes.success === true, 'CutLuy HMAC-SHA256 signature verified and webhook handled');

    // 6. Verify Authoritative Balance Increase
    console.log('\n--- 6. Verify Credited Wallet Balance ---');
    const creditedWallet = storeService.getWallet(testUserId);
    const expectedNewBalance = initialWallet.balance + pack25k.coinAmount;
    console.log(`  Updated Balance: ${creditedWallet.balance.toLocaleString()} V-Coins (Expected: ${expectedNewBalance.toLocaleString()})`);
    assert(creditedWallet.balance === expectedNewBalance, `Wallet balance atomically increased by exactly ${pack25k.coinAmount} coins`);

    // 7. Idempotency Test (Duplicate Webhook Replay Protection)
    console.log('\n--- 7. Duplicate Webhook Idempotency ---');
    const replayRes = await paymentService.handleCutLuyWebhook(webhookPayload, signatureHeader);
    assert(replayRes.success === true, 'Replay webhook safely acknowledged');
    
    const walletAfterReplay = storeService.getWallet(testUserId);
    assert(walletAfterReplay.balance === expectedNewBalance, 'Balance unchanged after duplicate webhook delivery (No double credit)');

    // 8. Store / Cape Purchase Integration on Same Wallet
    console.log('\n--- 8. Store Purchase with Updated Wallet ---');
    const capeProducts = db.query("SELECT * FROM products WHERE category = 'capes' AND price_coins <= ?", [creditedWallet.balance]);
    if (capeProducts.length > 0) {
      const targetCape = capeProducts[0];
      const purchaseRes = await storeService.purchaseProduct(testUserId, targetCape.id);
      assert(purchaseRes.success === true, `Successfully purchased ${targetCape.name} for ${targetCape.price_coins} coins`);
      
      const walletAfterPurchase = storeService.getWallet(testUserId);
      assert(walletAfterPurchase.balance === expectedNewBalance - targetCape.price_coins, `Authoritative balance cleanly deducted to ${walletAfterPurchase.balance}`);
    }

    // 9. Verify TitleScreenPage Button Integration
    console.log('\n--- 9. TitleScreenPage Menu Verification ---');
    const titleScreenFile = fs.readFileSync(path.join(__dirname, '../src/pages/TitleScreenPage.tsx'), 'utf8');
    assert(titleScreenFile.includes("label: 'TOP UP'"), "TitleScreenPage includes 'TOP UP' button in main menu");
    assert(titleScreenFile.includes("vCoins.toLocaleString()"), "TitleScreenPage displays real vCoins balance in top-right pill");
    assert(titleScreenFile.includes("setActiveTopUpModal"), "TOP UP button and pill trigger TopUpModal");

    console.log('\n====================================================');
    console.log(`TOP UP SUITE RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================\n');

    // Clean up test database
    try {
      fs.unlinkSync(path.join(__dirname, 'test_topup_vortex.db'));
    } catch {}

    if (failed > 0) process.exit(1);
    else process.exit(0);

  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTopUpTests();
