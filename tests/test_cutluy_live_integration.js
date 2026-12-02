const http = require('http');
const crypto = require('crypto');
const path = require('path');
const { DatabaseService } = require(path.resolve(__dirname, '../dist-electron/database/db.js'));
const { LogService } = require(path.resolve(__dirname, '../dist-electron/services/logService.js'));
const { AuthService } = require(path.resolve(__dirname, '../dist-electron/services/authService.js'));
const { CapeService } = require(path.resolve(__dirname, '../dist-electron/services/capeService.js'));
const { StoreService } = require(path.resolve(__dirname, '../dist-electron/services/storeService.js'));
const { CutLuyPaymentService } = require(path.resolve(__dirname, '../dist-electron/services/cutluyPaymentService.js'));
const { createPaymentServer } = require(path.resolve(__dirname, '../dist-electron/server.js'));

function httpRequest(port, method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: reqPath,
      method,
      headers: {
        ...headers,
        ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
      },
    }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function runLiveCutLuyTest() {
  console.log('================================================================');
  console.log('   VORTEX CLIENT — LIVE CUTLUY KHQR AUTO-PAYMENT INTEGRATION    ');
  console.log('================================================================\n');

  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const authService = new AuthService(db, logger);
  const capeService = new CapeService(db, logger);
  const storeService = new StoreService(db, logger);
  const paymentService = new CutLuyPaymentService(db, logger);

  const expressApp = createPaymentServer(db, logger, paymentService, authService, capeService, storeService);
  const server = expressApp.listen(4093);

  let passed = 0;
  const total = 10;
  function assert(cond, msg) {
    if (cond) {
      console.log(`[PASS] ${msg}`);
      passed++;
    } else {
      console.error(`[FAIL] ${msg}`);
      process.exitCode = 1;
    }
  }

  try {
    // 1. Live CutLuy Usage API
    const usage = await paymentService.getCutLuyUsage();
    assert(usage && typeof usage.limit === 'number' && typeof usage.remaining === 'number', `Live /v1/usage ok (plan: ${usage?.plan}, remaining: ${usage?.remaining}/${usage?.limit})`);

    // 2. Live Create Payment Order (reuses active pending CutLuy order if still valid, or creates one)
    const userId = 'usr_admin_001';
    const order = await paymentService.createPaymentOrder({
      userId,
      pack: { id: 'pkg_starter' },
    });
    assert(
      order && order.is_live === true && order.payment_id && !order.payment_id.startsWith('test_cl_') && order.qr_string && order.checkout_url?.includes('https://cutluy.com/pay/'),
      `Live POST /v1/payments returned real payment ID (${order.payment_id}) & KHQR`
    );

    // 3. ECC H SVG rendering via uqr
    assert(order.qr_svg && order.qr_svg.includes('<svg') && order.render_qr_url?.includes('https://cutluy.com/api/render/khqr/'), 'uqr renderSVG (ecc: H) and CutLuy render URL generated cleanly');

    // 4. Live GET /v1/payments/:id via local Express polling route
    const pollRes = await httpRequest(4093, 'GET', `/orders/${order.order_id}/status`);
    const pollJson = JSON.parse(pollRes.body);
    assert(pollRes.status === 200 && pollJson.status === 'pending', `Live status poll returned pending for ${order.order_id}`);

    // 5. CutLuy Paid Payments fetch works without error
    const paidList = await paymentService.getCutLuyPaidPayments(5);
    assert(paidList !== null && paidList !== undefined, 'Live GET /v1/payments?status=paid works cleanly');

    // 6. Webhook rejects bad signature
    const badWh = await httpRequest(4093, 'POST', '/webhooks/cutluy', '{"type":"payment.completed"}', {
      'Content-Type': 'application/json',
      'X-CutLuy-Signature': `t=${Math.floor(Date.now() / 1000)},v1=0000000000000000000000000000000000000000000000000000000000000000`,
    });
    assert(badWh.status === 400, 'Webhook rejects invalid HMAC-SHA256 signature (HTTP 400)');

    // 7. Webhook verifies authentic HMAC-SHA256 raw body signature & auto-credits V-Coins atomically
    const balBefore = storeService.getCoinBalance(userId);
    const ts = Math.floor(Date.now() / 1000);
    const eventPayload = JSON.stringify({
      id: `evt_live_test_${Date.now()}`,
      type: 'payment.completed',
      created: new Date().toISOString(),
      data: {
        payment: {
          id: order.payment_id,
          status: 'paid',
          amount: String(order.amount),
          currency: 'USD',
          reference_id: order.order_id,
          metadata: null,
          approved_at: new Date().toISOString(),
        },
      },
    });
    const sig = crypto.createHmac('sha256', paymentService.webhookSecret).update(`${ts}.${eventPayload}`).digest('hex');
    const okWh = await httpRequest(4093, 'POST', '/webhooks/cutluy', eventPayload, {
      'Content-Type': 'application/json',
      'X-CutLuy-Signature': `t=${ts},v1=${sig}`,
    });
    const balAfter = storeService.getCoinBalance(userId);
    assert(okWh.status === 200 && balAfter === balBefore + order.coin_amount, `Signed webhook fulfilled order and credited +${order.coin_amount} coins (${balBefore} -> ${balAfter})`);

    // 8. Replay protection: sending the exact same signed webhook event twice must NOT double-credit coins
    const replayWh = await httpRequest(4093, 'POST', '/webhooks/cutluy', eventPayload, {
      'Content-Type': 'application/json',
      'X-CutLuy-Signature': `t=${ts},v1=${sig}`,
    });
    const balAfterReplay = storeService.getCoinBalance(userId);
    assert(replayWh.status === 200 && balAfterReplay === balAfter, 'Webhook replay protection prevented duplicate coin crediting');

    // 9. Redirect pages /thank-you & /payment-failed respond HTTP 200 HTML
    const tyRes = await httpRequest(4093, 'GET', '/thank-you');
    const pfRes = await httpRequest(4093, 'GET', '/payment-failed');
    assert(tyRes.status === 200 && pfRes.status === 200, 'Redirect endpoints /thank-you and /payment-failed active');

    // 10. Package resolution works with minimum $0.01 rejection without polluting DB
    let minRejected = false;
    try {
      await paymentService.createPaymentOrder({ userId, pack: { id: 'tiny_test_pack', coins: 10, price: 0.001 } });
    } catch {
      minRejected = true;
    } finally {
      db.run('DELETE FROM coin_packages WHERE id = ?', ['tiny_test_pack']);
      db.persist();
    }
    assert(minRejected, 'Minimum amount < $0.01 properly rejected');

    console.log(`\nLIVE CUTLUY INTEGRATION SUMMARY: ${passed} / ${total} CHECKS PASSED.`);
    if (passed !== total) throw new Error('Some live CutLuy checks failed.');
  } finally {
    server.close();
  }
}

runLiveCutLuyTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
