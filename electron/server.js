"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymentServer = createPaymentServer;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const capeService_1 = require("./services/capeService");
const storeService_1 = require("./services/storeService");
function createPaymentServer(db, logger, paymentService, authService, capeService, storeService) {
    const capes = capeService || new capeService_1.CapeService(db, logger);
    const store = storeService || new storeService_1.StoreService(db, logger);
    const app = (0, express_1.default)();
    app.use((0, cors_1.default)());
    // Static serving for Cape Textures and Previews (works in dev, dist-electron, and packaged app.asar)
    const os = require('os');
    const fs = require('fs');
    const capeTexDirs = [
        path_1.default.join(__dirname, '..', 'data', 'capes', 'textures'),
        path_1.default.join(__dirname, '..', 'public', 'capes', 'textures'),
        path_1.default.join(__dirname, '..', 'dist', 'capes', 'textures'),
        path_1.default.resolve('data/capes/textures'),
        path_1.default.resolve('public/capes/textures'),
        path_1.default.join(os.homedir(), '.vortex-client', 'capes'),
    ];
    for (const d of capeTexDirs) {
        if (fs.existsSync(d)) app.use('/capes/textures', express_1.default.static(d));
    }
    const capePrevDirs = [
        path_1.default.join(__dirname, '..', 'data', 'capes', 'previews'),
        path_1.default.join(__dirname, '..', 'public', 'capes', 'previews'),
        path_1.default.join(__dirname, '..', 'dist', 'capes', 'previews'),
        path_1.default.resolve('data/capes/previews'),
        path_1.default.resolve('public/capes/previews'),
    ];
    for (const d of capePrevDirs) {
        if (fs.existsSync(d)) app.use('/capes/previews', express_1.default.static(d));
    }
    const petDirs = [
        path_1.default.join(__dirname, '..', 'data', 'pets'),
        path_1.default.join(__dirname, '..', 'public', 'pets'),
        path_1.default.join(__dirname, '..', 'dist', 'pets'),
        path_1.default.resolve('data/pets'),
        path_1.default.resolve('public/pets'),
    ];
    for (const d of petDirs) {
        if (fs.existsSync(d)) app.use('/pets', express_1.default.static(d));
    }
    // Webhook raw body middleware for signature verification (Section 17 & 18)
    // Must NOT be parsed as JSON before HMAC signature verification
    const handleWebhookRequest = async (req, res) => {
        const signatureHeader = req.headers['x-cutluy-signature'];
        const rawBody = req.body;
        try {
            logger.log('auth', 'Received incoming CutLuy webhook notification', {
                hasSignature: !!signatureHeader,
                length: rawBody?.length || 0,
            });
            const result = await paymentService.handleCutLuyWebhook(rawBody, signatureHeader);
            return res.status(200).json(result);
        }
        catch (err) {
            logger.log('error', `CutLuy webhook processing failed: ${err.message}`);
            return res.status(400).json({ error: 'webhook_failed', message: err.message });
        }
    };

    app.post('/webhooks/cutluy', express_1.default.raw({ type: 'application/json' }), handleWebhookRequest);
    app.post('/api/store/payments/webhook', express_1.default.raw({ type: 'application/json' }), handleWebhookRequest);
    // Standard JSON parser for all subsequent API endpoints
    app.use(express_1.default.json());
    // Helper auth middleware
    const requireAuth = (req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'unauthorized', message: 'Missing token' });
        }
        const token = authHeader.split(' ')[1];
        const user = authService.verifyToken(token);
        if (!user) {
            return res.status(401).json({ error: 'unauthorized', message: 'Invalid or expired session' });
        }
        req.user = user;
        next();
    };
    const requireAdmin = (req, res, next) => {
        requireAuth(req, res, () => {
            const user = req.user;
            if (user.role !== 'owner' && user.role !== 'admin') {
                return res.status(403).json({ error: 'forbidden', message: 'Administrator privileges required' });
            }
            next();
        });
    };
    // Section 5 & 32: Get Active Coin Packages
    app.get('/api/coin-packages', (_req, res) => {
        try {
            const packages = paymentService.getCoinPackages();
            return res.json({ success: true, packages });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // Section 8 & 32: Create Payment Order
    app.post('/api/payments/create', requireAuth, async (req, res) => {
        const user = req.user;
        const { packageId } = req.body;
        if (!packageId) {
            return res.status(400).json({ error: 'missing_package', message: 'packageId is required' });
        }
        try {
            const order = await paymentService.createPaymentOrder(user.id, packageId);
            return res.status(201).json({
                success: true,
                data: order,
            });
        }
        catch (err) {
            logger.log('error', `Failed to create payment: ${err.message}`);
            return res.status(400).json({ error: 'payment_creation_failed', message: err.message });
        }
    });
    // Section 12 & 32: Check Payment Status (supports /api/payments/:orderId/status and /orders/:orderId/status)
    app.get(['/api/payments/:orderId/status', '/orders/:orderId/status'], async (req, res) => {
        const orderId = String(req.params.orderId);
        try {
            const status = await paymentService.getPaymentStatus(orderId);
            return res.json({ success: true, status: status.status, data: status });
        }
        catch (err) {
            return res.status(404).json({ error: 'not_found', message: err.message });
        }
    });

    // CutLuy Success & Failure Redirect Pages (for browser checkout redirects)
    app.get('/thank-you', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(`<!DOCTYPE html><html><body style="background:#0B0A0E;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;padding:32px;border:1px solid rgba(34,197,94,0.4);border-radius:16px;background:#12101C;"><h1 style="color:#4ade80;">✓ Payment Received</h1><p style="color:#cbd5e1;">Your V-Coins are automatically credited in VORTEX CLIENT. You can close this tab now.</p></div></body></html>`);
    });
    app.get('/payment-failed', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(`<!DOCTYPE html><html><body style="background:#0B0A0E;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;padding:32px;border:1px solid rgba(239,68,68,0.4);border-radius:16px;background:#12101C;"><h1 style="color:#f87171;">Payment Expired or Cancelled</h1><p style="color:#cbd5e1;">Please return to VORTEX CLIENT to generate a fresh KHQR code.</p></div></body></html>`);
    });
    // Section 31 & 32: Cancel Payment
    app.post('/api/payments/:orderId/cancel', requireAuth, async (req, res) => {
        const user = req.user;
        const orderId = String(req.params.orderId);
        try {
            const result = paymentService.cancelPaymentOrder(orderId, user.id);
            return res.json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ error: 'cancel_failed', message: err.message });
        }
    });
    // Section 24 & 32: User Payment History
    app.get('/api/payments/history', requireAuth, async (req, res) => {
        const user = req.user;
        try {
            const history = paymentService.getUserPaymentHistory(user.id);
            return res.json({ success: true, data: history });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // Section 32: Coins Balance
    app.get('/api/coins/balance', requireAuth, (req, res) => {
        const user = req.user;
        const balance = db.queryOne('SELECT balance FROM coin_balances WHERE user_id = ?', [user.id]);
        return res.json({ success: true, balance: balance?.balance || 0 });
    });
    // Section 32: Coins Transactions
    app.get('/api/coins/transactions', requireAuth, (req, res) => {
        const user = req.user;
        const txs = db.query('SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [user.id]);
        return res.json({ success: true, data: txs });
    });
    // Section 25 & 32: Admin Payments List
    app.get('/api/admin/payments', requireAdmin, (req, res) => {
        const { orderId, status, search } = req.query;
        try {
            const payments = paymentService.getAdminPayments({
                orderId: orderId,
                status: status,
                search: search,
            });
            const stats = paymentService.getAdminRevenueStats();
            return res.json({ success: true, data: payments, stats });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // Section 25 & 32: Admin Payment Details
    app.get('/api/admin/payments/:orderId', requireAdmin, (req, res) => {
        const { orderId } = req.params;
        const order = db.queryOne('SELECT * FROM payment_orders WHERE order_id = ?', [orderId]);
        if (!order)
            return res.status(404).json({ error: 'not_found', message: 'Order not found' });
        const txs = db.query('SELECT * FROM payment_transactions WHERE payment_order_id = ?', [order.id]);
        const coinTxs = db.query('SELECT * FROM coin_transactions WHERE order_id = ?', [order.order_id]);
        const audit = db.query('SELECT * FROM audit_logs WHERE target_id = ? ORDER BY created_at DESC', [order.order_id]);
        return res.json({ success: true, order, transactions: txs, coinTransactions: coinTxs, auditLogs: audit });
    });
    // Section 26 & 32: Admin CutLuy Usage
    app.get('/api/admin/payment-usage', requireAdmin, async (_req, res) => {
        try {
            const usage = await paymentService.getCutLuyUsage();
            return res.json({ success: true, data: usage });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // Section 28: Redirect URL Settings
    app.get('/api/settings/redirects', (_req, res) => {
        const successUrl = db.queryOne('SELECT value FROM settings WHERE key = ?', ['paymentSuccessUrl'])?.value || process.env.PAYMENT_SUCCESS_URL || 'https://vortexclient.net/thank-you';
        const failureUrl = db.queryOne('SELECT value FROM settings WHERE key = ?', ['paymentFailureUrl'])?.value || process.env.PAYMENT_FAILURE_URL || 'https://vortexclient.net/payment-failed';
        return res.json({ success: true, successUrl, failureUrl });
    });
    app.post('/api/settings/redirects', requireAdmin, (req, res) => {
        const { successUrl, failureUrl } = req.body;
        if (successUrl) {
            db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['paymentSuccessUrl', successUrl]);
        }
        if (failureUrl) {
            db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['paymentFailureUrl', failureUrl]);
        }
        return res.json({ success: true, message: 'Redirect URLs updated' });
    });
    // ==========================================
    // CAPE SYSTEM REST API (Section 13)
    // ==========================================
    // GET /api/capes - List all active store capes
    app.get('/api/capes', (req, res) => {
        try {
            const { category, query, rarity, featured } = req.query;
            const list = capes.getCapes({
                category: category,
                query: query,
                rarity: rarity,
                featuredOnly: featured === 'true' || featured === '1',
            });
            return res.json({ success: true, data: list });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // GET /api/capes/:id - Get cape details
    app.get('/api/capes/:id', (req, res) => {
        const id = String(req.params.id);
        const cape = capes.getCapeById(id);
        if (!cape) {
            return res.status(404).json({ error: 'not_found', message: 'Cape not found' });
        }
        return res.json({ success: true, data: cape });
    });
    // GET /api/me/capes - Get authenticated user's cape inventory
    app.get('/api/me/capes', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const inventory = capes.getUserCapes(user.id);
            return res.json({ success: true, data: inventory });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // GET /api/me/cape - Get user's equipped cape
    app.get('/api/me/cape', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const equipped = capes.getEquippedCape(user.id);
            return res.json({ success: true, data: equipped });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // POST /api/capes/:id/purchase - Buy cape with VORTEX Coins
    app.post('/api/capes/:id/purchase', requireAuth, async (req, res) => {
        const user = req.user;
        const id = String(req.params.id);
        try {
            const result = await capes.purchaseCape(user.id, id);
            return res.status(201).json({
                success: true,
                data: result,
            });
        }
        catch (err) {
            logger.log('error', `Cape purchase failed: ${err.message}`);
            return res.status(400).json({ error: 'purchase_failed', message: err.message });
        }
    });
    // POST /api/capes/:id/equip - Equip owned cape
    app.post('/api/capes/:id/equip', requireAuth, (req, res) => {
        const user = req.user;
        const id = String(req.params.id);
        const { profileId } = req.body || {};
        try {
            const result = capes.equipCape(user.id, id, profileId);
            return res.json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ error: 'equip_failed', message: err.message });
        }
    });
    // POST /api/capes/unequip - Unequip cape
    app.post('/api/capes/unequip', requireAuth, (req, res) => {
        const user = req.user;
        const { profileId } = req.body || {};
        try {
            const result = capes.unequipCape(user.id, profileId);
            return res.json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ error: 'unequip_failed', message: err.message });
        }
    });
    // GET /api/capes/transactions - Purchase history
    app.get('/api/capes/transactions', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const txs = capes.getCapeTransactions(user.id);
            return res.json({ success: true, data: txs });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // GET /api/me/cape-settings - Get user cape preferences
    app.get('/api/me/cape-settings', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const settings = capes.getCapeSettings(user.id);
            return res.json({ success: true, data: settings });
        }
        catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });
    // POST /api/me/cape-settings - Update user cape preferences
    app.post('/api/me/cape-settings', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const updated = capes.updateCapeSettings(user.id, req.body);
            return res.json({ success: true, data: updated });
        }
        catch (err) {
            return res.status(400).json({ error: 'update_failed', message: err.message });
        }
    });
    // GET /api/minecraft/cape - Minecraft Client Integration endpoint (Section 13)
    // Can be called by the Minecraft mod with ?username=... or ?uuid=... or with auth Bearer
    app.get('/api/minecraft/cape', (req, res) => {
        const authHeader = req.headers.authorization;
        let identifier = (req.query.username || req.query.uuid || req.query.player);
        if (!identifier && authHeader?.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            const user = authService.verifyToken(token);
            if (user)
                identifier = user.id;
        }
        if (!identifier) {
            // Return currently selected launcher account's cape
            const active = db.queryOne('SELECT username FROM minecraft_accounts WHERE selected = 1');
            identifier = active?.username || 'VortexPlayer';
        }
        try {
            const result = capes.getMinecraftCape(identifier);
            return res.json(result);
        }
        catch (err) {
            return res.json({ enabled: false, error: err.message });
        }
    });

    const sendCapeTextureBufferOrFile = (res, capeObj) => {
        if (res.headersSent) return true;
        const fs = require('fs');
        const path = require('path');
        const os = require('os');
        const url = capeObj?.textureUrl || capeObj?.texture_url || '';
        if (url.startsWith('data:image/png;base64,')) {
            const buf = Buffer.from(url.replace('data:image/png;base64,', ''), 'base64');
            res.setHeader('Content-Type', 'image/png');
            res.send(buf);
            return true;
        }
        const resolvedFile = capes.resolveTextureFilePath(capeObj);
        if (resolvedFile && fs.existsSync(resolvedFile)) {
            res.setHeader('Content-Type', 'image/png');
            res.sendFile(path.resolve(resolvedFile));
            return true;
        }
        const localEquipped = path.join(os.homedir(), '.vortex-client', 'game', 'capes', 'equipped_cape.png');
        if (!capeObj && fs.existsSync(localEquipped)) {
            res.setHeader('Content-Type', 'image/png');
            res.sendFile(localEquipped);
            return true;
        }
        return false;
    };

    // Direct raw PNG texture endpoint for Minecraft gameplay & mod injection
    app.get(['/api/minecraft/cape/:identifier.png', '/api/minecraft/cape/texture/:identifier', '/api/capes/:id/texture'], (req, res) => {
        let identifier = (req.params.identifier || req.params.id || '').replace('.png', '');
        try {
            const directCape = capes.getCapeById(identifier);
            if (directCape && sendCapeTextureBufferOrFile(res, directCape)) {
                return;
            }
            const result = capes.getMinecraftCape(identifier);
            if (result && result.enabled && result.cape && sendCapeTextureBufferOrFile(res, result.cape)) {
                return;
            }
        } catch {}
        if (!sendCapeTextureBufferOrFile(res, null)) {
            res.status(404).send('Cape texture not found');
        }
    });

    app.get('/api/minecraft/cape/:identifier', (req, res) => {
        const identifier = req.params.identifier;
        if (identifier.endsWith('.png')) {
            const cleanId = identifier.replace('.png', '');
            try {
                const directCape = capes.getCapeById(cleanId);
                if (directCape && sendCapeTextureBufferOrFile(res, directCape)) {
                    return;
                }
                const result = capes.getMinecraftCape(cleanId);
                if (result && result.enabled && result.cape && sendCapeTextureBufferOrFile(res, result.cape)) {
                    return;
                }
            } catch {}
            if (!sendCapeTextureBufferOrFile(res, null)) {
                res.status(404).send('Cape texture not found');
            }
            return;
        }
        try {
            const result = capes.getMinecraftCape(identifier);
            return res.json(result);
        } catch (err) {
            return res.json({ enabled: false, error: err.message });
        }
    });

    // ==========================================
    // STORE SYSTEM REST API (Sections 3, 4, 5, 6, 8, 9, 10, 11, 20, 26, 27, 29)
    // ==========================================
    // GET /api/store/categories
    app.get('/api/store/categories', (_req, res) => {
        try {
            const categories = store.getCategories();
            return res.json({ success: true, data: categories });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // GET /api/store/products
    app.get('/api/store/products', (req, res) => {
        try {
            const { category, search, sort, page, limit } = req.query;
            let userId = undefined;
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const u = authService.verifyToken(authHeader.split(' ')[1]);
                if (u) userId = u.id;
            }
            const result = store.getProducts({
                category: category,
                search: search,
                sort: sort,
                page: page,
                limit: limit,
                userId
            });
            return res.json({ success: true, ...result });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // GET /api/store/products/:id
    app.get('/api/store/products/:id', (req, res) => {
        try {
            const id = String(req.params.id);
            let userId = undefined;
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const u = authService.verifyToken(authHeader.split(' ')[1]);
                if (u) userId = u.id;
            }
            const prod = store.getProductById(id);
            if (!prod) {
                return res.status(404).json({ error: 'not_found', message: 'Product not found' });
            }
            let isOwned = false;
            if (userId) {
                const owned = db.queryOne('SELECT id FROM user_products WHERE user_id = ? AND product_id = ? AND active = 1', [userId, prod.id]);
                isOwned = !!owned;
            }
            return res.json({ success: true, data: { ...prod, isOwned } });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // POST /api/store/products/:id/purchase
    app.post('/api/store/products/:id/purchase', requireAuth, async (req, res) => {
        const user = req.user;
        const productId = String(req.params.id);
        const idempotencyKey = req.headers['idempotency-key'] || req.body?.idempotencyKey;
        try {
            const result = await store.purchaseProduct(user.id, productId, idempotencyKey);
            return res.status(200).json({ success: true, data: result });
        } catch (err) {
            const msg = err.message || 'Purchase failed';
            const status = msg.includes('Insufficient') ? 422 : msg.includes('already own') ? 409 : msg.includes('not found') ? 404 : 400;
            return res.status(status).json({ error: 'purchase_failed', message: msg });
        }
    });

    // GET /api/store/inventory
    app.get('/api/store/inventory', requireAuth, (req, res) => {
        const user = req.user;
        const { category } = req.query;
        try {
            const items = store.getUserInventory(user.id, category);
            return res.json({ success: true, data: items });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // POST /api/inventory/:id/equip
    app.post('/api/inventory/:id/equip', requireAuth, (req, res) => {
        const user = req.user;
        const id = String(req.params.id);
        try {
            const result = store.equipInventoryItem(user.id, id);
            return res.json({ success: true, data: result });
        } catch (err) {
            return res.status(400).json({ error: 'equip_failed', message: err.message });
        }
    });

    // POST /api/inventory/:id/unequip
    app.post('/api/inventory/:id/unequip', requireAuth, (req, res) => {
        const user = req.user;
        const id = String(req.params.id);
        try {
            const result = store.unequipInventoryItem(user.id, id);
            return res.json({ success: true, data: result });
        } catch (err) {
            return res.status(400).json({ error: 'unequip_failed', message: err.message });
        }
    });

    // GET /api/store/purchases
    app.get('/api/store/purchases', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const purchases = store.getPurchases(user.id);
            return res.json({ success: true, data: purchases });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // GET /api/store/wallet
    app.get('/api/store/wallet', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const wallet = store.getWallet(user.id);
            const transactions = store.getCoinTransactions(user.id);
            return res.json({ success: true, data: { wallet, transactions } });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // POST /api/store/topup
    app.post('/api/store/topup', requireAuth, async (req, res) => {
        const user = req.user;
        const { packageId } = req.body;
        if (!packageId) return res.status(400).json({ error: 'missing_package', message: 'packageId is required' });
        try {
            const order = await paymentService.createPaymentOrder(user.id, packageId);
            return res.status(201).json({ success: true, data: order });
        } catch (err) {
            return res.status(400).json({ error: 'topup_failed', message: err.message });
        }
    });

    // GET /api/store/payments/:id - Get payment details by ID
    app.get('/api/store/payments/:id', async (req, res) => {
        const orderId = String(req.params.id);
        try {
            const status = await paymentService.getPaymentStatus(orderId);
            return res.json({ success: true, data: status });
        } catch (err) {
            return res.status(404).json({ error: 'not_found', message: err.message });
        }
    });



    // ==========================================
    // COSMETICS EXTENDED ENDPOINTS (Section 48)
    // ==========================================
    app.get('/api/cosmetics/me', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const inventory = capes.getUserCapes(user.id);
            const equipped = capes.getEquippedCape(user.id);
            return res.json({ success: true, data: { inventory, equipped } });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    app.get('/api/cosmetics/me/equipped', requireAuth, (req, res) => {
        const user = req.user;
        try {
            const equipped = capes.getEquippedCape(user.id);
            return res.json({ success: true, data: equipped });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    app.get('/api/cosmetics/cape/:id', (req, res) => {
        const id = String(req.params.id);
        const cape = capes.getCapeById(id);
        if (!cape) return res.status(404).json({ error: 'not_found', message: 'Cape not found' });
        return res.json({ success: true, data: cape });
    });

    app.get('/api/cosmetics/cape/:id/texture', (req, res) => {
        const id = String(req.params.id);
        const cape = capes.getCapeById(id);
        const fs = require('fs');
        const path = require('path');
        const os = require('os');
        const url = cape?.textureUrl || cape?.texture_url || '';
        if (url.startsWith('data:image/png;base64,')) {
            const buf = Buffer.from(url.replace('data:image/png;base64,', ''), 'base64');
            res.setHeader('Content-Type', 'image/png');
            return res.send(buf);
        }
        if (cape) {
            const resolvedFile = capes.resolveTextureFilePath(cape);
            if (resolvedFile && fs.existsSync(resolvedFile)) {
                res.setHeader('Content-Type', 'image/png');
                return res.sendFile(path.resolve(resolvedFile));
            }
        }
        const localEquipped = path.join(os.homedir(), '.vortex-client', 'game', 'capes', 'equipped_cape.png');
        if (fs.existsSync(localEquipped)) {
            res.setHeader('Content-Type', 'image/png');
            return res.sendFile(localEquipped);
        }
        return res.status(404).send('Texture not found');
    });

    app.post('/api/cosmetics/me/equip', requireAuth, (req, res) => {
        const user = req.user;
        const { capeId, profileId } = req.body || {};
        if (!capeId) return res.status(400).json({ error: 'missing_cape_id', message: 'capeId is required' });
        try {
            const result = capes.equipCape(user.id, capeId, profileId);
            return res.json({ success: true, data: result });
        } catch (err) {
            return res.status(400).json({ error: 'equip_failed', message: err.message });
        }
    });

    app.post('/api/cosmetics/me/unequip', requireAuth, (req, res) => {
        const user = req.user;
        const { profileId } = req.body || {};
        try {
            const result = capes.unequipCape(user.id, profileId);
            return res.json({ success: true, data: result });
        } catch (err) {
            return res.status(400).json({ error: 'unequip_failed', message: err.message });
        }
    });

    app.post('/api/cosmetics/session/validate', (req, res) => {
        const authHeader = req.headers.authorization;
        const token = (req.body?.token) || (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);
        if (!token) return res.status(401).json({ error: 'unauthorized', message: 'Session token required' });
        const user = authService.verifyToken(token);
        if (!user) return res.status(403).json({ error: 'forbidden', message: 'Invalid or expired session token' });
        const equipped = capes.getEquippedCape(user.id);
        return res.json({ success: true, data: { user: { id: user.id, username: user.username }, equipped } });
    });

    // ==========================================
    // ADMIN STORE MANAGEMENT
    // ==========================================
    // GET /api/admin/store/products
    app.get('/api/admin/store/products', requireAdmin, (_req, res) => {
        try {
            const products = db.query('SELECT * FROM products ORDER BY created_at DESC');
            return res.json({ success: true, data: products });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // POST /api/admin/store/products
    app.post('/api/admin/store/products', requireAdmin, (req, res) => {
        try {
            const product = store.adminCreateProduct(req.body);
            return res.status(201).json({ success: true, data: product });
        } catch (err) {
            return res.status(400).json({ error: 'create_failed', message: err.message });
        }
    });

    // PATCH /api/admin/store/products/:id
    app.patch('/api/admin/store/products/:id', requireAdmin, (req, res) => {
        const id = String(req.params.id);
        try {
            const success = store.adminUpdateProduct(id, req.body);
            return res.json({ success });
        } catch (err) {
            return res.status(400).json({ error: 'update_failed', message: err.message });
        }
    });

    // DELETE /api/admin/store/products/:id
    app.delete('/api/admin/store/products/:id', requireAdmin, (req, res) => {
        const id = String(req.params.id);
        try {
            const success = store.adminDeleteProduct(id);
            return res.json({ success });
        } catch (err) {
            return res.status(400).json({ error: 'delete_failed', message: err.message });
        }
    });

    // GET /api/admin/store/purchases
    app.get('/api/admin/store/purchases', requireAdmin, (req, res) => {
        const limit = parseInt(req.query.limit) || 100;
        try {
            const purchases = store.adminGetAllPurchases(limit);
            return res.json({ success: true, data: purchases });
        } catch (err) {
            return res.status(500).json({ error: 'server_error', message: err.message });
        }
    });

    // POST /api/admin/store/purchases/:id/refund
    app.post('/api/admin/store/purchases/:id/refund', requireAdmin, (req, res) => {
        const user = req.user;
        const purchaseId = String(req.params.id);
        try {
            const result = store.adminRefundPurchase(user.id, purchaseId);
            return res.json({ success: true, data: result });
        } catch (err) {
            return res.status(400).json({ error: 'refund_failed', message: err.message });
        }
    });

    return app;
}

if (require.main === module) {
    const path = require('path');
    const os = require('os');
    const { initDatabase } = require('./database/db');
    const { LogService } = require('./services/logService');
    const { AuthService } = require('./services/authService');
    const { CapeService } = require('./services/capeService');
    const { StoreService } = require('./services/storeService');
    const { CutLuyPaymentService } = require('./services/cutluyPaymentService');

    const dataDir = process.env.VORTEX_DATA_DIR || path.join(os.homedir(), '.vortex-client');
    const db = initDatabase(dataDir);
    const logger = new LogService(dataDir);
    const authService = new AuthService(db, logger);
    const capeService = new CapeService(db, logger);
    const storeService = new StoreService(db, logger);
    const paymentService = new CutLuyPaymentService(db, logger);

    const app = createPaymentServer(db, logger, paymentService, authService, capeService, storeService);
    app.get('/', (_req, res) => {
        res.json({ ok: true, service: 'VORTEX CLIENT API', version: '1.0.0' });
    });

    const port = Number(process.env.PORT || 4000);
    app.listen(port, '0.0.0.0', () => {
        console.log(`[Backend] VORTEX REST API listening on http://0.0.0.0:${port}`);
    });
}
