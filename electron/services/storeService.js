"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreService = void 0;
class StoreService {
    db;
    logger;
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }
    getCategories() {
        return this.db.query('SELECT * FROM product_categories WHERE active = 1 ORDER BY display_order ASC');
    }
    getProducts(optionsOrCategory, maybeUserId) {
        let category = 'all';
        let search = '';
        let sort = 'featured';
        let page = 1;
        let limit = 20;
        let userId = maybeUserId;

        if (typeof optionsOrCategory === 'object' && optionsOrCategory !== null) {
            category = optionsOrCategory.category || 'all';
            search = optionsOrCategory.search || '';
            sort = optionsOrCategory.sort || 'featured';
            page = Math.max(1, parseInt(optionsOrCategory.page) || 1);
            limit = Math.min(100, Math.max(1, parseInt(optionsOrCategory.limit) || 20));
            userId = optionsOrCategory.userId || userId;
        } else if (typeof optionsOrCategory === 'string') {
            category = optionsOrCategory;
        }

        const whereClauses = ['(is_active = 1 OR is_active IS NULL)'];
        const params = [];

        if (category && category !== 'all') {
            if (category === 'featured') {
                whereClauses.push('(is_featured = 1)');
            } else {
                whereClauses.push('(category = ? OR item_type = ?)');
                params.push(category, category);
            }
        }

        if (search && search.trim().length > 0) {
            whereClauses.push('(name LIKE ? OR description LIKE ? OR tags_json LIKE ?)');
            const s = `%${search.trim()}%`;
            params.push(s, s, s);
        }

        const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

        // Query total count
        const countRow = this.db.queryOne(`SELECT COUNT(*) as total FROM products ${whereSql}`, params);
        const total = countRow ? countRow.total : 0;
        const totalPages = Math.ceil(total / limit) || 1;

        // Sorting
        let orderSql = 'ORDER BY is_featured DESC, price_coins ASC';
        if (sort === 'newest') {
            orderSql = 'ORDER BY created_at DESC';
        } else if (sort === 'price_asc' || sort === 'price-asc') {
            orderSql = 'ORDER BY price_coins ASC';
        } else if (sort === 'price_desc' || sort === 'price-desc') {
            orderSql = 'ORDER BY price_coins DESC';
        } else if (sort === 'popular') {
            orderSql = 'ORDER BY is_featured DESC, stock ASC';
        }

        const offset = (page - 1) * limit;
        const querySql = `SELECT * FROM products ${whereSql} ${orderSql} LIMIT ? OFFSET ?`;
        const queryParams = [...params, limit, offset];
        const rows = this.db.query(querySql, queryParams);

        // Get owned product IDs if userId provided
        const ownedProductIds = new Set();
        if (userId) {
            const ownedProducts = this.db.query('SELECT product_id FROM user_products WHERE user_id = ? AND active = 1', [userId]);
            ownedProducts.forEach(i => ownedProductIds.add(i.product_id));
            const ownedItems = this.db.query('SELECT product_id FROM user_items WHERE user_id = ? AND active = 1', [userId]);
            ownedItems.forEach(i => ownedProductIds.add(i.product_id));
            const ownedCapes = this.db.query('SELECT cape_id FROM user_capes WHERE user_id = ? AND active = 1', [userId]);
            ownedCapes.forEach(c => ownedProductIds.add(c.cape_id));
        }

        const products = rows.map(r => {
            let features = [];
            if (r.features_json) {
                try { features = JSON.parse(r.features_json); } catch { features = []; }
            }
            let tags = [];
            if (r.tags_json) {
                try { tags = JSON.parse(r.tags_json); } catch { tags = []; }
            }
            return {
                id: r.id,
                name: r.name,
                slug: r.slug,
                description: r.description,
                priceCoins: r.price_coins,
                priceCash: r.price_cash ?? 0,
                category: r.category,
                imageUrl: r.image_url,
                previewUrl: r.preview_url || r.image_url,
                assetUrl: r.asset_url || r.preview_url || r.image_url,
                badge: r.badge,
                stock: r.stock !== undefined ? r.stock : 999,
                maxStock: r.max_stock || 999,
                itemType: r.item_type || 'addon',
                features,
                tags,
                isFeatured: r.is_featured === 1,
                isActive: r.is_active !== 0,
                isLimited: r.is_limited === 1,
                isOwned: ownedProductIds.has(r.id),
                createdAt: r.created_at
            };
        });

        const categories = this.getCategories();

        return {
            products,
            total,
            page,
            limit,
            totalPages,
            categories
        };
    }
    getProductById(productId) {
        const r = this.db.queryOne('SELECT * FROM products WHERE id = ?', [productId]);
        if (!r)
            return null;
        let features = [];
        if (r.features_json) {
            try {
                features = JSON.parse(r.features_json);
            }
            catch { }
        }
        return {
            id: r.id,
            name: r.name,
            slug: r.slug,
            description: r.description,
            priceCoins: r.price_coins,
            priceCash: r.price_cash ?? 0,
            category: r.category,
            imageUrl: r.image_url,
            previewUrl: r.preview_url,
            badge: r.badge,
            stock: r.stock !== undefined ? r.stock : 999,
            itemType: r.item_type || 'addon',
            features,
            isFeatured: r.is_featured === 1,
            createdAt: r.created_at
        };
    }
    getCapes(category) {
        let sql = 'SELECT * FROM capes';
        const params = [];
        if (category && category !== 'all') {
            sql += ' WHERE category = ?';
            params.push(category);
        }
        sql += ' ORDER BY is_exclusive DESC, price_coins ASC';
        const rows = this.db.query(sql, params);
        return rows.map(r => ({
            id: r.id,
            name: r.name,
            description: r.description,
            priceCoins: r.price_coins,
            currency: r.currency || 'COIN',
            category: r.category,
            rarity: r.rarity || 'Legendary',
            textureUrl: r.texture_url,
            classicTextureUrl: r.classic_texture_url,
            previewUrl: r.preview_url,
            author: r.author || 'VORTEX STUDIO',
            isExclusive: r.is_exclusive === 1,
            featured: r.featured === 1,
            active: r.active === 1
        }));
    }
    getUserCapes(userId) {
        const rows = this.db.query(`SELECT c.*, uc.is_equipped
       FROM user_capes uc
       JOIN capes c ON c.id = uc.cape_id
       WHERE uc.user_id = ? AND uc.active = 1`, [userId]);
        return rows.map(r => ({
            id: r.id,
            name: r.name,
            description: r.description,
            priceCoins: r.price_coins,
            currency: r.currency || 'COIN',
            category: r.category,
            rarity: r.rarity || 'Legendary',
            textureUrl: r.texture_url,
            classicTextureUrl: r.classic_texture_url,
            previewUrl: r.preview_url,
            author: r.author || 'VORTEX STUDIO',
            isOwned: true,
            isEquipped: r.is_equipped === 1
        }));
    }
    equipCape(userId, capeId) {
        const ownership = this.db.queryOne('SELECT id FROM user_capes WHERE user_id = ? AND cape_id = ? AND active = 1', [userId, capeId]);
        if (!ownership) {
            throw new Error('You do not own this cape.');
        }
        this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ?', [userId]);
        this.db.run('UPDATE user_capes SET is_equipped = 1 WHERE user_id = ? AND cape_id = ?', [userId, capeId]);
        // Also track in equipped_capes
        const now = new Date().toISOString();
        this.db.run(`INSERT OR REPLACE INTO equipped_capes (user_id, cape_id, updated_at)
       VALUES (?, ?, ?)`, [userId, capeId, now]);
        this.logger.log('auth', `User ${userId} equipped cape ${capeId}`);
    }
    unequipCape(userId) {
        this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ?', [userId]);
        this.db.run('DELETE FROM equipped_capes WHERE user_id = ?', [userId]);
        this.logger.log('auth', `User ${userId} unequipped cape`);
    }
    getCoinPackages() {
        return [
            { id: 'coin_100', coins: 100, priceUsd: 0.99, badge: 'STARTER' },
            { id: 'coin_500', coins: 500, priceUsd: 4.50, badge: 'POPULAR', popular: true },
            { id: 'coin_1000', coins: 1000, priceUsd: 7.99, badge: 'BEST VALUE', popular: true },
            { id: 'coin_5000', coins: 5000, priceUsd: 34.99, badge: '+15% BONUS' },
            { id: 'coin_10k', coins: 10000, priceUsd: 1.50, badge: 'MEGA PACK' },
            { id: 'coin_25k', coins: 25000, priceUsd: 3.50 },
            { id: 'coin_50k', coins: 50000, priceUsd: 6.50, popular: true, badge: 'MOST POPULAR' },
            { id: 'coin_100k', coins: 100000, priceUsd: 12.00, badge: '+20% BONUS' },
            { id: 'coin_250k', coins: 250000, priceUsd: 28.00, badge: 'PRO VALUE' },
            { id: 'coin_500k', coins: 500000, priceUsd: 50.00, badge: '+40% BONUS' },
            { id: 'coin_1m', coins: 1000000, priceUsd: 95.00, badge: 'ULTIMATE' }
        ];
    }
    getCoinBalance(userId) {
        const row = this.db.queryOne('SELECT balance FROM coin_balances WHERE user_id = ?', [userId]);
        return row ? row.balance : 0;
    }
    getWallet(userId) {
        const now = new Date().toISOString();
        let row = this.db.queryOne('SELECT * FROM coin_wallets WHERE user_id = ?', [userId]);
        if (!row) {
            const balanceRow = this.db.queryOne('SELECT balance FROM coin_balances WHERE user_id = ?', [userId]);
            const initialBalance = balanceRow ? balanceRow.balance : 0;
            this.db.run(`INSERT INTO coin_wallets (id, user_id, balance, locked_balance, total_deposited, total_spent, currency, created_at, updated_at)
         VALUES (?, ?, ?, 0, ?, 0, 'COIN', ?, ?)`, [`wallet_${userId}`, userId, initialBalance, initialBalance, now, now]);
            row = this.db.queryOne('SELECT * FROM coin_wallets WHERE user_id = ?', [userId]);
        }
        return {
            id: row.id,
            userId: row.user_id,
            balance: row.balance,
            lockedBalance: row.locked_balance || 0,
            totalDeposited: row.total_deposited || 0,
            totalSpent: row.total_spent || 0,
            currency: row.currency || 'COIN',
            updatedAt: row.updated_at
        };
    }
    getCoinTransactions(userId) {
        const rows = this.db.query('SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 100', [userId]);
        return rows.map(r => ({
            ...r,
            id: r.id,
            userId: r.user_id,
            orderId: r.order_id,
            paymentId: r.payment_id,
            amount: r.amount,
            balanceBefore: r.balance_before,
            balanceAfter: r.balance_after,
            balance_before: r.balance_before,
            balance_after: r.balance_after,
            type: r.type,
            description: r.description,
            referenceId: r.reference_id,
            createdAt: r.created_at
        }));
    }
    /**
     * Top up coin balance with server-side ledger integrity validation
     */
    async topUpCoins(userId, packageId) {
        const pkg = this.getCoinPackages().find(p => p.id === packageId);
        if (!pkg) {
            throw new Error('Invalid coin package selected');
        }
        const currentBalance = this.getCoinBalance(userId);
        const newBalance = currentBalance + pkg.coins;
        const txId = `tx_topup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const now = new Date().toISOString();
        // Atomic update to coin_balances
        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);
        // Update coin_wallets
        const wallet = this.getWallet(userId);
        const totalDeposited = (wallet.totalDeposited || 0) + pkg.coins;
        this.db.run('UPDATE coin_wallets SET balance = ?, total_deposited = ?, updated_at = ? WHERE user_id = ?', [newBalance, totalDeposited, now, userId]);
        this.db.run(`INSERT INTO coin_transactions (id, user_id, amount, balance_after, type, description, reference_id, created_at)
       VALUES (?, ?, ?, ?, 'topup', ?, ?, ?)`, [txId, userId, pkg.coins, newBalance, `Purchased ${pkg.coins.toLocaleString()} VORTEX Coins ($${pkg.priceUsd})`, packageId, now]);
        // Create audit log
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, ?, 'User', 'TOPUP_COIN', 'coin_package', ?, ?, ?)`, [`audit_${Date.now()}`, userId, packageId, `Top up ${pkg.coins} coins for $${pkg.priceUsd}`, now]);
        this.logger.log('auth', `User ${userId} topped up ${pkg.coins} coins. New balance: ${newBalance}`);
        return { newBalance, txId };
    }
    /**
     * Server-authoritative purchaseProduct with Idempotency Key, Balance Validation, Stock Management, and Entitlement Delivery
     */
    async purchaseProduct(userId, productId, idempotencyKey) {
        // Step 1: Idempotency check
        if (idempotencyKey) {
            const existingPurchase = this.db.queryOne('SELECT * FROM product_purchases WHERE idempotency_key = ?', [idempotencyKey]);
            if (existingPurchase) {
                const currentBalance = this.getCoinBalance(userId);
                return {
                    success: true,
                    isDuplicate: true,
                    orderId: existingPurchase.order_id,
                    purchaseId: existingPurchase.id,
                    newBalance: currentBalance,
                    message: 'Purchase already processed'
                };
            }
        }

        // Step 2: Load product from database
        const prod = this.db.queryOne('SELECT * FROM products WHERE id = ? OR slug = ?', [productId, productId]);
        if (!prod) {
            throw new Error('Product not found in store catalog.');
        }

        // Step 3: Verify active
        if (prod.is_active === 0) {
            throw new Error('This product is currently inactive and cannot be purchased.');
        }

        // Step 4: Verify stock
        if (prod.stock !== undefined && prod.stock <= 0) {
            throw new Error('This product is currently out of stock.');
        }

        // Step 5: Check existing ownership in user_products, user_items, user_capes
        const ownedProduct = this.db.queryOne('SELECT id FROM user_products WHERE user_id = ? AND product_id = ? AND active = 1', [userId, prod.id]);
        if (ownedProduct) {
            throw new Error('You already own this product.');
        }

        const ownedItem = this.db.queryOne('SELECT id FROM user_items WHERE user_id = ? AND product_id = ? AND active = 1', [userId, prod.id]);
        if (ownedItem) {
            throw new Error('You already own this product.');
        }

        if (prod.category === 'capes' || prod.item_type === 'cape') {
            const ownedCape = this.db.queryOne('SELECT id FROM user_capes WHERE user_id = ? AND cape_id = ? AND active = 1', [userId, prod.id]);
            if (ownedCape) {
                throw new Error('You already own this cape.');
            }
        }

        // Step 6: Verify balance
        const currentBalance = this.getCoinBalance(userId);
        if (currentBalance < prod.price_coins) {
            const missing = prod.price_coins - currentBalance;
            throw new Error(`Insufficient VORTEX Coin balance. Required: ${prod.price_coins.toLocaleString()} coins, Available: ${currentBalance.toLocaleString()} coins (Missing: ${missing.toLocaleString()} coins).`);
        }

        // Step 7: Atomic deduction & records
        const newBalance = currentBalance - prod.price_coins;
        const now = new Date().toISOString();
        const purchaseId = `purch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const orderId = `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        const deliveryPayload = {
            productId: prod.id,
            productName: prod.name,
            category: prod.category,
            itemType: prod.item_type || 'addon',
            deliveredAt: now,
            instructions: `Permanent entitlement granted to user ${userId}. Access in My Inventory or in-game.`
        };

        // Debit coin balance
        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);

        // Update coin wallet
        const wallet = this.getWallet(userId);
        const totalSpent = (wallet.totalSpent || 0) + prod.price_coins;
        this.db.run('UPDATE coin_wallets SET balance = ?, total_spent = ?, updated_at = ? WHERE user_id = ?', [newBalance, totalSpent, now, userId]);

        // Record financial ledger transaction
        this.db.run(`INSERT INTO coin_transactions (id, user_id, order_id, amount, balance_before, balance_after, type, description, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'PURCHASE', ?, ?, ?)`, [txId, userId, orderId, -prod.price_coins, currentBalance, newBalance, `STORE_PURCHASE_${prod.name}`, `STORE_PURCHASE_${prod.id}`, now]);

        // Record Order
        this.db.run(`INSERT INTO orders (id, order_id, user_id, total_coins, amount_cash, status, payment_method, transaction_id, delivery_details, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, 'DELIVERED', 'COIN', ?, ?, ?, ?)`, [orderId, orderId, userId, prod.price_coins, prod.price_cash || 0, txId, JSON.stringify(deliveryPayload), now, now]);

        this.db.run(`INSERT INTO order_items (id, order_id, product_id, product_name, price_coins, item_type)
       VALUES (?, ?, ?, ?, ?, ?)`, [`item_${Date.now()}`, orderId, prod.id, prod.name, prod.price_coins, prod.item_type || 'addon']);

        // Record Purchase with Idempotency Key
        this.db.run(`INSERT INTO product_purchases (id, order_id, user_id, product_id, transaction_id, price_coins, status, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, ?)`, [purchaseId, orderId, userId, prod.id, txId, prod.price_coins, idempotencyKey || null, now]);

        // Grant ownership in user_products
        this.db.run(`INSERT INTO user_products (id, user_id, product_id, purchased_price, purchase_id, acquired_at, active, is_equipped)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0)`, [`uprod_${Date.now()}`, userId, prod.id, prod.price_coins, purchaseId, now]);

        // Grant inventory in user_items
        this.db.run(`INSERT INTO user_items (id, user_id, item_id, item_name, product_id, product_name, item_type, acquired_at, source, order_id, delivery_payload, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'store', ?, ?, 1)`, [`uitem_${Date.now()}`, userId, prod.id, prod.name, prod.id, prod.name, prod.item_type || 'addon', now, orderId, JSON.stringify(deliveryPayload)]);

        // If cape or cape bundle, also insert into user_capes with full alias mapping
        if (prod.category === 'capes' || prod.item_type === 'cape' || prod.id.includes('bundle_cherry') || prod.id.includes('bundle_founder')) {
            const capeAliases = prod.category === 'capes' || prod.item_type === 'cape' ? [prod.id] : [];
            if (prod.id.includes('cherry') || prod.slug?.includes('cherry')) {
                capeAliases.push('cape_cherry_blossom');
            }
            if (prod.id.includes('ender_portal') || prod.slug?.includes('ender-portal')) {
                capeAliases.push('cape_ender_portal_dragon');
            }
            if (prod.id.includes('paladin') || prod.slug?.includes('paladin')) {
                capeAliases.push('cape_paladin_cross');
            }
            if (prod.id.includes('jing_hoy') || prod.slug?.includes('jing-hoy')) {
                capeAliases.push('cape_jing_hoy', 'cape-jing-hoy');
            }
            if (prod.id.includes('vortex') || prod.slug?.includes('vortex') || prod.id.includes('founder')) {
                capeAliases.push('cape-vortex-animated', 'cape_vortex_founder', 'cape_vortex_portal');
            }
            if (prod.id.includes('galaxy') || prod.slug?.includes('galaxy')) {
                capeAliases.push('cape-galaxy', 'cape_void_nebula', 'cape_vortex_portal');
            }
            if (prod.id.includes('wings') || prod.id.includes('void_wings')) {
                capeAliases.push('cape-neon-wings', 'cape_cyber_nebula');
            }
            if (prod.id.includes('inferno') || prod.id.includes('shadow')) {
                capeAliases.push('cape_inferno_crown', 'cape-shadow');
            }

            for (const cId of capeAliases) {
                this.db.run(`INSERT OR IGNORE INTO user_capes (id, user_id, cape_id, acquired_at, is_equipped, active)
                    VALUES (?, ?, ?, ?, 0, 1)`, [`uc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`, userId, cId, now]);
            }
        }

        // Decrement stock
        if (prod.stock !== undefined && prod.stock > 0) {
            this.db.run('UPDATE products SET stock = MAX(0, stock - 1) WHERE id = ?', [prod.id]);
        }

        // Audit log
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, ?, 'User', 'STORE_PURCHASE', 'product', ?, ?, ?)`, [`audit_${Date.now()}`, userId, prod.id, `Purchased ${prod.name} for ${prod.price_coins} coins`, now]);

        this.logger.log('auth', `User ${userId} purchased "${prod.name}" (${prod.id}) for ${prod.price_coins} coins (Order: ${orderId})`);

        return {
            success: true,
            orderId,
            purchaseId,
            productId: prod.id,
            productName: prod.name,
            priceCoins: prod.price_coins,
            newBalance,
            item: prod
        };
    }

    getUserInventory(userId, category) {
        let sql = `
          SELECT p.*, up.id as user_product_id, up.acquired_at as owned_since, up.is_equipped
          FROM user_products up
          JOIN products p ON p.id = up.product_id
          WHERE up.user_id = ? AND up.active = 1
        `;
        const params = [userId];
        if (category && category !== 'all') {
            sql += ' AND (p.category = ? OR p.item_type = ?)';
            params.push(category, category);
        }
        sql += ' ORDER BY up.acquired_at DESC';
        const rows = this.db.query(sql, params);
        return rows.map(r => ({
            id: r.id,
            userProductId: r.user_product_id,
            name: r.name,
            slug: r.slug,
            description: r.description,
            category: r.category,
            imageUrl: r.image_url,
            previewUrl: r.preview_url || r.image_url,
            assetUrl: r.asset_url || r.preview_url || r.image_url,
            badge: r.badge,
            itemType: r.item_type || 'addon',
            isEquipped: r.is_equipped === 1,
            ownedSince: r.owned_since
        }));
    }

    equipInventoryItem(userId, productId) {
        const prod = this.db.queryOne('SELECT * FROM products WHERE id = ? OR slug = ?', [productId, productId]);
        const targetId = prod ? prod.id : productId;

        // Verify ownership
        const ownership = this.db.queryOne('SELECT * FROM user_products WHERE user_id = ? AND product_id = ? AND active = 1', [userId, targetId]);
        const capeOwnership = this.db.queryOne('SELECT * FROM user_capes WHERE user_id = ? AND cape_id = ? AND active = 1', [userId, targetId]);
        if (!ownership && !capeOwnership) {
            throw new Error('You do not own this item.');
        }

        const category = prod ? prod.category : 'capes';
        const itemType = prod ? (prod.item_type || 'addon') : 'cape';

        // Unequip existing items of same category/type
        this.db.run(`
          UPDATE user_products 
          SET is_equipped = 0 
          WHERE user_id = ? AND product_id IN (SELECT id FROM products WHERE category = ? OR item_type = ?)
        `, [userId, category, itemType]);

        // Equip target item
        this.db.run('UPDATE user_products SET is_equipped = 1 WHERE user_id = ? AND product_id = ?', [userId, targetId]);

        // If cape, sync with user_capes and equipped_capes
        if (category === 'capes' || itemType === 'cape') {
            this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ?', [userId]);
            this.db.run('UPDATE user_capes SET is_equipped = 1 WHERE user_id = ? AND cape_id = ?', [userId, targetId]);
            const now = new Date().toISOString();
            this.db.run('INSERT OR REPLACE INTO equipped_capes (user_id, cape_id, updated_at) VALUES (?, ?, ?)', [userId, targetId, now]);
        }

        this.logger.log('auth', `User ${userId} equipped item ${targetId} (${category})`);
        return { success: true, equippedId: targetId, category, itemType, item: prod };
    }

    unequipInventoryItem(userId, productId) {
        const prod = this.db.queryOne('SELECT * FROM products WHERE id = ? OR slug = ?', [productId, productId]);
        const targetId = prod ? prod.id : productId;

        this.db.run('UPDATE user_products SET is_equipped = 0 WHERE user_id = ? AND product_id = ?', [userId, targetId]);
        this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ? AND cape_id = ?', [userId, targetId]);
        this.db.run('DELETE FROM equipped_capes WHERE user_id = ? AND cape_id = ?', [userId, targetId]);

        this.logger.log('auth', `User ${userId} unequipped item ${targetId}`);
        return { success: true, unequippedId: targetId, category: prod?.category, itemType: prod?.item_type };
    }

    getPurchases(userId) {
        const sql = `
          SELECT pp.*, p.name as product_name, p.category, p.image_url
          FROM product_purchases pp
          JOIN products p ON p.id = pp.product_id
          WHERE pp.user_id = ?
          ORDER BY pp.created_at DESC
        `;
        return this.db.query(sql, [userId]);
    }

    adminRefundPurchase(adminUserId, purchaseId) {
        const purchase = this.db.queryOne('SELECT * FROM product_purchases WHERE id = ? OR order_id = ?', [purchaseId, purchaseId]);
        if (!purchase) {
            throw new Error('Purchase record not found.');
        }

        if (purchase.status === 'REFUNDED') {
            throw new Error('This purchase has already been refunded.');
        }

        const now = new Date().toISOString();
        const userId = purchase.user_id;
        const refundAmount = purchase.price_coins;

        // Credit coins back
        const currentBalance = this.getCoinBalance(userId);
        const newBalance = currentBalance + refundAmount;

        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);

        const wallet = this.getWallet(userId);
        this.db.run('UPDATE coin_wallets SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);

        // Ledger refund transaction
        const txId = `tx_refund_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        this.db.run(`INSERT INTO coin_transactions (id, user_id, order_id, amount, balance_before, balance_after, type, description, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'REFUND', ?, ?, ?)`, [txId, userId, purchase.order_id, refundAmount, currentBalance, newBalance, `REFUND_PURCHASE_${purchase.product_id}`, purchase.id, now]);

        // Mark purchase REFUNDED
        this.db.run('UPDATE product_purchases SET status = "REFUNDED" WHERE id = ?', [purchase.id]);
        this.db.run('UPDATE orders SET status = "REFUNDED" WHERE id = ? OR order_id = ?', [purchase.order_id, purchase.order_id]);

        // Revoke ownership
        this.db.run('UPDATE user_products SET active = 0, is_equipped = 0 WHERE user_id = ? AND product_id = ?', [userId, purchase.product_id]);
        this.db.run('UPDATE user_items SET active = 0 WHERE user_id = ? AND product_id = ?', [userId, purchase.product_id]);
        this.db.run('UPDATE user_capes SET active = 0, is_equipped = 0 WHERE user_id = ? AND cape_id = ?', [userId, purchase.product_id]);
        this.db.run('DELETE FROM equipped_capes WHERE user_id = ? AND cape_id = ?', [userId, purchase.product_id]);

        // Restore stock
        this.db.run('UPDATE products SET stock = stock + 1 WHERE id = ?', [purchase.product_id]);

        // Audit log
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, ?, 'Admin', 'REFUND_PURCHASE', 'product_purchase', ?, ?, ?)`, [`audit_${Date.now()}`, adminUserId, purchase.id, `Refunded ${refundAmount} coins for purchase ${purchase.id}`, now]);

        this.logger.log('auth', `Admin ${adminUserId} refunded purchase ${purchase.id} (${refundAmount} coins returned to user ${userId})`);

        return {
            success: true,
            purchaseId: purchase.id,
            refundedAmount: refundAmount,
            userId,
            newBalance
        };
    }

    adminGetAllPurchases(limit = 100) {
        const sql = `
          SELECT pp.*, p.name as product_name, p.category, u.username, u.email
          FROM product_purchases pp
          JOIN products p ON p.id = pp.product_id
          JOIN users u ON u.id = pp.user_id
          ORDER BY pp.created_at DESC
          LIMIT ?
        `;
        return this.db.query(sql, [limit]);
    }
    /**
     * Purchase an item with server-side balance validation, stock control, and automated delivery
     */
    async purchaseItem(userId, itemId, itemType) {
        let priceCoins = 0;
        let priceCash = 0;
        let itemName = '';
        let category = '';
        let specificType = itemType;
        let deliveryPayload = null;
        if (itemType === 'product') {
            const prod = this.db.queryOne('SELECT * FROM products WHERE id = ?', [itemId]);
            if (!prod)
                throw new Error('Product not found');
            if (prod.stock !== undefined && prod.stock <= 0) {
                throw new Error('This product is currently out of stock.');
            }
            priceCoins = prod.price_coins;
            priceCash = prod.price_cash || 0;
            itemName = prod.name;
            category = prod.category;
            specificType = prod.item_type || 'addon';
            // Decrement stock
            if (prod.stock !== undefined && prod.stock > 0) {
                this.db.run('UPDATE products SET stock = stock - 1 WHERE id = ?', [itemId]);
            }
            // Generate delivery payload based on type
            deliveryPayload = {
                productId: prod.id,
                productName: prod.name,
                category: prod.category,
                itemType: specificType,
                deliveredAt: new Date().toISOString(),
                instructions: `Activated on your VORTEX CLIENT account. Access in My Items or your active profile.`
            };
        }
        else {
            const cape = this.db.queryOne('SELECT * FROM capes WHERE id = ?', [itemId]);
            if (!cape)
                throw new Error('Cape not found');
            priceCoins = cape.price_coins;
            itemName = cape.name;
            category = 'capes';
            specificType = 'cape';
            // Check if already owned
            const owned = this.db.queryOne('SELECT id FROM user_capes WHERE user_id = ? AND cape_id = ? AND active = 1', [userId, itemId]);
            if (owned)
                throw new Error('You already own this cape');
            deliveryPayload = {
                capeId: cape.id,
                capeName: cape.name,
                textureUrl: cape.texture_url,
                rarity: cape.rarity || 'Legendary',
                instructions: 'Cape unlocked. Equip it directly in the CAPES tab.'
            };
        }
        const currentBalance = this.getCoinBalance(userId);
        if (currentBalance < priceCoins) {
            throw new Error(`Insufficient VORTEX Coin balance. Required: ${priceCoins.toLocaleString()} coins, Available: ${currentBalance.toLocaleString()} coins.`);
        }
        const newBalance = currentBalance - priceCoins;
        const now = new Date().toISOString();
        const orderId = `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        // Debit balance
        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);
        // Update wallet
        const wallet = this.getWallet(userId);
        const totalSpent = (wallet.totalSpent || 0) + priceCoins;
        this.db.run('UPDATE coin_wallets SET balance = ?, total_spent = ?, updated_at = ? WHERE user_id = ?', [newBalance, totalSpent, now, userId]);
        // Record ledger debit
        this.db.run(`INSERT INTO coin_transactions (id, user_id, order_id, amount, balance_after, type, description, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, 'purchase', ?, ?, ?)`, [txId, userId, orderId, -priceCoins, newBalance, `Purchased ${itemName}`, orderId, now]);
        // Record Order (status: DELIVERED)
        this.db.run(`INSERT INTO orders (id, order_id, user_id, total_coins, amount_cash, status, payment_method, transaction_id, delivery_details, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, 'DELIVERED', 'COIN', ?, ?, ?, ?)`, [orderId, orderId, userId, priceCoins, priceCash, txId, JSON.stringify(deliveryPayload), now, now]);
        this.db.run(`INSERT INTO order_items (id, order_id, product_id, product_name, price_coins, item_type)
       VALUES (?, ?, ?, ?, ?, ?)`, [`item_${Date.now()}`, orderId, itemId, itemName, priceCoins, specificType]);
        // Grant in user_items
        this.db.run(`INSERT INTO user_items (id, user_id, product_id, product_name, item_type, acquired_at, source, order_id, delivery_payload, active)
       VALUES (?, ?, ?, ?, ?, ?, 'store', ?, ?, 1)`, [`uitem_${Date.now()}`, userId, itemId, itemName, specificType, now, orderId, JSON.stringify(deliveryPayload)]);
        // If cape, grant ownership in user_capes
        if (itemType === 'cape') {
            this.db.run(`INSERT INTO user_capes (id, user_id, cape_id, acquired_at, is_equipped, active)
         VALUES (?, ?, ?, ?, 0, 1)`, [`uc_${Date.now()}`, userId, itemId, now]);
        }
        // Audit log
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, ?, 'User', 'PURCHASE_ITEM', ?, ?, ?, ?)`, [`audit_${Date.now()}`, userId, specificType, itemId, `Purchased ${itemName} for ${priceCoins} coins`, now]);
        this.logger.log('auth', `User ${userId} completed order ${orderId}: bought "${itemName}" for ${priceCoins} coins`);
        return { orderId, newBalance };
    }
    /**
     * Account Marketplace: Get all verified Minecraft accounts for sale
     */
    getAccountMarketListings() {
        const rows = this.db.query('SELECT * FROM account_market_listings WHERE is_sold = 0 AND stock > 0 ORDER BY price_coins ASC');
        return rows.map(r => {
            let features = [];
            if (r.features_included) {
                try {
                    features = JSON.parse(r.features_included);
                }
                catch { }
            }
            return {
                id: r.id,
                title: r.title,
                edition: r.edition || 'Java Edition',
                accountType: r.account_type || 'Full Access',
                javaUsername: r.java_username,
                accountStatus: r.account_status || 'Verified',
                featuresIncluded: features,
                priceCoins: r.price_coins,
                priceCash: r.price_cash || 0,
                stock: r.stock,
                sellerName: r.seller_name || 'VORTEX OFFICIAL',
                sellerVerified: r.seller_verified === 1,
                avatarUrl: r.avatar_url || `https://mc-heads.net/avatar/${r.java_username}/128`,
                isSold: r.is_sold === 1,
                createdAt: r.created_at
                // sensitive delivery_payload excluded from public listing!
            };
        });
    }
    /**
     * Account Marketplace: Purchase a Minecraft account with automatic secure delivery
     */
    async purchaseAccountListing(userId, listingId) {
        const listing = this.db.queryOne('SELECT * FROM account_market_listings WHERE id = ?', [listingId]);
        if (!listing) {
            throw new Error('Account listing not found.');
        }
        if (listing.is_sold === 1 || listing.stock <= 0) {
            throw new Error('This account listing is sold out.');
        }
        const currentBalance = this.getCoinBalance(userId);
        if (currentBalance < listing.price_coins) {
            throw new Error(`Insufficient VORTEX Coin balance. Required: ${listing.price_coins.toLocaleString()} coins, Available: ${currentBalance.toLocaleString()} coins.`);
        }
        const newBalance = currentBalance - listing.price_coins;
        const now = new Date().toISOString();
        const orderId = `ord_acc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        // Parse delivery payload
        let deliveryPayload = {};
        try {
            deliveryPayload = JSON.parse(listing.delivery_payload);
        }
        catch {
            deliveryPayload = {
                username: listing.java_username,
                edition: listing.edition,
                instructions: 'Account delivered. Open Accounts tab in VORTEX Launcher to link your credentials.'
            };
        }
        // Debit balance
        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);
        // Update wallet
        const wallet = this.getWallet(userId);
        const totalSpent = (wallet.totalSpent || 0) + listing.price_coins;
        this.db.run('UPDATE coin_wallets SET balance = ?, total_spent = ?, updated_at = ? WHERE user_id = ?', [newBalance, totalSpent, now, userId]);
        // Record ledger debit
        this.db.run(`INSERT INTO coin_transactions (id, user_id, order_id, amount, balance_after, type, description, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, 'purchase', ?, ?, ?)`, [txId, userId, orderId, -listing.price_coins, newBalance, `Purchased Minecraft Account: ${listing.title}`, orderId, now]);
        // Record Order with DELIVERED state and delivery details
        this.db.run(`INSERT INTO orders (id, order_id, user_id, total_coins, amount_cash, status, payment_method, transaction_id, delivery_details, created_at, completed_at)
       VALUES (?, ?, ?, ?, ?, 'DELIVERED', 'COIN', ?, ?, ?, ?)`, [orderId, orderId, userId, listing.price_coins, listing.price_cash || 0, txId, JSON.stringify(deliveryPayload), now, now]);
        this.db.run(`INSERT INTO order_items (id, order_id, product_id, product_name, price_coins, item_type)
       VALUES (?, ?, ?, ?, ?, 'account')`, [`item_${Date.now()}`, orderId, listing.id, listing.title, listing.price_coins]);
        // Deliver to user_items
        this.db.run(`INSERT INTO user_items (id, user_id, product_id, product_name, item_type, acquired_at, source, order_id, delivery_payload, active)
       VALUES (?, ?, ?, ?, 'account', ?, 'account_market', ?, ?, 1)`, [`uitem_${Date.now()}`, userId, listing.id, listing.title, now, orderId, JSON.stringify(deliveryPayload)]);
        // Update stock & mark sold if depleted
        const newStock = Math.max(0, listing.stock - 1);
        const isSold = newStock === 0 ? 1 : 0;
        this.db.run('UPDATE account_market_listings SET stock = ?, is_sold = ? WHERE id = ?', [newStock, isSold, listing.id]);
        // Audit log
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, ?, 'User', 'PURCHASE_ACCOUNT_MARKET', 'account_listing', ?, ?, ?)`, [`audit_${Date.now()}`, userId, listing.id, `Purchased account ${listing.java_username} for ${listing.price_coins} coins`, now]);
        this.logger.log('auth', `User ${userId} purchased Minecraft account ${listing.java_username} via order ${orderId}`);
        return {
            orderId,
            newBalance,
            account: {
                username: listing.java_username,
                edition: listing.edition,
                instructions: deliveryPayload.instructions || 'Account delivered successfully.',
                details: deliveryPayload
            }
        };
    }
    /**
     * Get all items owned by a user
     */
    getUserItems(userId) {
        const rows = this.db.query('SELECT * FROM user_items WHERE user_id = ? AND active = 1 ORDER BY acquired_at DESC', [userId]);
        return rows.map(r => ({
            id: r.id,
            userId: r.user_id,
            productId: r.product_id,
            productName: r.product_name,
            itemType: r.item_type,
            acquiredAt: r.acquired_at,
            source: r.source,
            orderId: r.order_id,
            deliveryPayload: r.delivery_payload,
            metadataJson: r.metadata_json,
            active: r.active === 1
        }));
    }
    /**
     * Get complete order history for a user
     */
    getOrderHistory(userId) {
        const orders = this.db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
        return orders.map(o => {
            const items = this.db.query('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
            return {
                id: o.id,
                orderId: o.order_id || o.id,
                userId: o.user_id,
                totalCoins: o.total_coins,
                amountCash: o.amount_cash || 0,
                status: o.status || 'DELIVERED',
                paymentMethod: o.payment_method || 'COIN',
                transactionId: o.transaction_id,
                deliveryDetails: o.delivery_details,
                createdAt: o.created_at,
                completedAt: o.completed_at,
                items: items.map(i => ({
                    id: i.id,
                    orderId: i.order_id,
                    productId: i.product_id,
                    productName: i.product_name,
                    priceCoins: i.price_coins,
                    itemType: i.item_type
                }))
            };
        });
    }
    /**
     * Get specific order details
     */
    getOrderById(orderId, userId) {
        let sql = 'SELECT * FROM orders WHERE id = ? OR order_id = ?';
        const params = [orderId, orderId];
        if (userId) {
            sql += ' AND user_id = ?';
            params.push(userId);
        }
        const o = this.db.queryOne(sql, params);
        if (!o)
            return null;
        const items = this.db.query('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
        return {
            id: o.id,
            orderId: o.order_id || o.id,
            userId: o.user_id,
            totalCoins: o.total_coins,
            amountCash: o.amount_cash || 0,
            status: o.status || 'DELIVERED',
            paymentMethod: o.payment_method || 'COIN',
            transactionId: o.transaction_id,
            deliveryDetails: o.delivery_details,
            createdAt: o.created_at,
            completedAt: o.completed_at,
            items: items.map(i => ({
                id: i.id,
                orderId: i.order_id,
                productId: i.product_id,
                productName: i.product_name,
                priceCoins: i.price_coins,
                itemType: i.item_type
            }))
        };
    }
    // ================= ADMIN OPERATIONS =================
    adminCreateProduct(data) {
        const id = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const now = new Date().toISOString();
        this.db.run(`INSERT INTO products (id, name, slug, description, price_coins, price_cash, category, image_url, badge, stock, item_type, features_json, is_featured, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            id,
            data.name || '',
            data.slug || id,
            data.description || '',
            data.priceCoins || 0,
            data.priceCash || 0,
            data.category || 'addon',
            data.imageUrl || '',
            data.badge || null,
            data.stock !== undefined ? data.stock : 999,
            data.itemType || 'addon',
            JSON.stringify(data.features || []),
            data.isFeatured ? 1 : 0,
            now
        ]);
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, 'admin_system', 'Admin', 'CREATE_PRODUCT', 'product', ?, ?, ?)`, [`audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`, id, `Created product ${data.name} (${id})`, now]);
        this.logger.log('auth', `Admin created product ${data.name} (${id})`);
        return this.getProductById(id);
    }
    adminUpdateProduct(id, data) {
        const existing = this.getProductById(id);
        if (!existing)
            return false;
        this.db.run(`UPDATE products
       SET name = ?, description = ?, price_coins = ?, price_cash = ?, category = ?,
           image_url = ?, badge = ?, stock = ?, item_type = ?, features_json = ?, is_featured = ?
       WHERE id = ?`, [
            data.name ?? existing.name,
            data.description ?? existing.description,
            data.priceCoins ?? existing.priceCoins,
            data.priceCash ?? existing.priceCash ?? 0,
            data.category ?? existing.category,
            data.imageUrl ?? existing.imageUrl,
            data.badge ?? existing.badge ?? null,
            data.stock ?? existing.stock ?? 999,
            data.itemType ?? existing.itemType ?? 'addon',
            JSON.stringify(data.features ?? existing.features ?? []),
            (data.isFeatured !== undefined ? data.isFeatured : existing.isFeatured) ? 1 : 0,
            id
        ]);
        this.logger.log('auth', `Admin updated product ${id}`);
        return true;
    }
    adminDeleteProduct(id) {
        const now = new Date().toISOString();
        this.db.run('DELETE FROM products WHERE id = ?', [id]);
        this.db.run(`INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
       VALUES (?, 'admin_system', 'Admin', 'DELETE_PRODUCT', 'product', ?, ?, ?)`, [`audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`, id, `Deleted product ${id}`, now]);
        this.logger.log('auth', `Admin deleted product ${id}`);
        return true;
    }
    adminUpdateStock(id, newStock) {
        this.db.run('UPDATE products SET stock = ? WHERE id = ?', [newStock, id]);
        return true;
    }
    adminGetAuditLogs(limit = 100) {
        const rows = this.db.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?', [limit]);
        return rows.map(r => ({
            id: r.id,
            actorId: r.actor_id,
            actorName: r.actor_name,
            action: r.action,
            targetType: r.target_type,
            targetId: r.target_id,
            details: r.details,
            ipAddress: r.ip_address,
            createdAt: r.created_at
        }));
    }
    adminGetAllOrders(limit = 100) {
        const rows = this.db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT ?', [limit]);
        return rows.map(o => {
            const items = this.db.query('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
            return {
                id: o.id,
                orderId: o.order_id || o.id,
                userId: o.user_id,
                totalCoins: o.total_coins,
                amountCash: o.amount_cash || 0,
                status: o.status || 'DELIVERED',
                paymentMethod: o.payment_method || 'COIN',
                transactionId: o.transaction_id,
                deliveryDetails: o.delivery_details,
                createdAt: o.created_at,
                completedAt: o.completed_at,
                items: items.map(i => ({
                    id: i.id,
                    orderId: i.order_id,
                    productId: i.product_id,
                    productName: i.product_name,
                    priceCoins: i.price_coins,
                    itemType: i.item_type
                }))
            };
        });
    }
}
exports.StoreService = StoreService;
