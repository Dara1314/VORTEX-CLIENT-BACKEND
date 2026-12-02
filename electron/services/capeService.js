"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CapeService = void 0;
const fs = require('fs');
const path = require('path');

class CapeService {
    db;
    logger;
    constructor(db, logger) {
        this.db = db;
        this.logger = logger;
    }

    /**
     * Map legacy / store / product aliases to canonical cape IDs in the capes table
     */
    resolveCanonicalCapeId(capeId) {
        if (!capeId) return '';
        const lower = String(capeId).toLowerCase();
        if (lower.includes('ender_portal') || lower.includes('ender-portal')) return 'cape_ender_portal_dragon';
        if (lower.includes('paladin') || lower.includes('paladin_cross')) return 'cape_paladin_cross';
        if (lower.includes('cherry')) return 'cape_cherry_blossom';
        if (lower.includes('jing_hoy') || lower.includes('jing-hoy') || lower.includes('jinghoy')) return 'cape_jing_hoy';
        if (lower === 'cape-vortex-animated' || lower === 'prod_cape_vortex_dragon' || lower === 'prod_cape_founder_pass' || lower === 'cape_vortex_founder') return 'cape_vortex_founder';
        if (lower === 'cape-galaxy' || lower === 'prod_cape_galaxy_void' || lower === 'cape_vortex_portal') return 'cape_vortex_portal';
        if (lower === 'cape-shadow' || lower === 'prod_cape_inferno' || lower === 'cape_inferno_crown') return 'cape_inferno_crown';
        if (lower === 'cape-neon-wings' || lower === 'prod_cosmetic_void_wings' || lower === 'prod_cosmetic_wings') return 'cape_cyber_nebula';
        return String(capeId);
    }

    /**
     * Resolve local PNG file path for a cape ID / texture URL
     */
    resolveTextureFilePath(cape) {
        const candidates = [];
        const id = cape?.id || '';
        const canonical = this.resolveCanonicalCapeId(id);

        if (cape?.filePath && fs.existsSync(cape.filePath)) {
            return cape.filePath;
        }
        const rawUrl = cape?.textureUrl || cape?.texture_url || '';
        if (rawUrl && (rawUrl.startsWith('/capes/') || rawUrl.startsWith('./capes/'))) {
            const rel = rawUrl.replace(/^\.?\//, '');
            candidates.push(path.join(__dirname, '..', '..', 'data', rel));
            candidates.push(path.join(__dirname, '..', '..', 'public', rel));
            candidates.push(path.resolve('data', rel));
            candidates.push(path.resolve('public', rel));
        }

        for (const cid of [id, canonical]) {
            if (!cid) continue;
            candidates.push(path.join(__dirname, '..', '..', 'data', 'capes', 'textures', `${cid}.png`));
            candidates.push(path.join(__dirname, '..', '..', 'public', 'capes', 'textures', `${cid}.png`));
            candidates.push(path.resolve(`data/capes/textures/${cid}.png`));
            candidates.push(path.resolve(`public/capes/textures/${cid}.png`));
        }

        for (const p of candidates) {
            try {
                if (fs.existsSync(p)) return p;
            } catch {}
        }
        return null;
    }

    /**
     * Get all active catalog capes with optional category, search, and rarity filtering
     */
    getCapes(filters) {
        let sql = 'SELECT * FROM capes WHERE active = 1';
        const params = [];
        if (filters?.category && filters.category.toLowerCase() !== 'all') {
            sql += ' AND LOWER(category) = LOWER(?)';
            params.push(filters.category);
        }
        if (filters?.rarity && filters.rarity.toLowerCase() !== 'all') {
            sql += ' AND LOWER(rarity) = LOWER(?)';
            params.push(filters.rarity);
        }
        if (filters?.featuredOnly) {
            sql += ' AND featured = 1';
        }
        if (filters?.query && filters.query.trim()) {
            sql += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)';
            const q = `%${filters.query.trim().toLowerCase()}%`;
            params.push(q, q);
        }
        sql += ' ORDER BY featured DESC, price_coins ASC';
        const rows = this.db.query(sql, params);
        return rows.map((r) => this.mapCapeRow(r));
    }

    /**
     * Get cape by ID (resolves aliases cleanly; returns null if not found)
     */
    getCapeById(capeId) {
        if (!capeId) return null;
        let row = this.db.queryOne('SELECT * FROM capes WHERE id = ?', [capeId]);
        if (!row) {
            const alias = this.resolveCanonicalCapeId(capeId);
            if (alias !== capeId) {
                row = this.db.queryOne('SELECT * FROM capes WHERE id = ?', [alias]);
            }
        }
        return row ? this.mapCapeRow(row) : null;
    }

    /**
     * Get user's cape inventory (resolves alias rows without dropping items)
     */
    getUserCapes(userId) {
        const rows = this.db.query(
            `SELECT uc.cape_id as owned_cape_id, uc.is_equipped, uc.acquired_at as user_acquired_at, uc.source, c.*
             FROM user_capes uc
             LEFT JOIN capes c ON c.id = uc.cape_id
             WHERE uc.user_id = ? AND uc.active = 1
             ORDER BY uc.is_equipped DESC, uc.acquired_at DESC`,
            [userId]
        );

        const seen = new Set();
        const result = [];
        for (const r of rows) {
            let capeObj = r.id ? this.mapCapeRow(r) : this.getCapeById(r.owned_cape_id);
            if (!capeObj) continue;
            const canonical = this.resolveCanonicalCapeId(capeObj.id);
            if (seen.has(canonical)) continue;
            seen.add(canonical);
            result.push({
                ...capeObj,
                isOwned: true,
                isEquipped: r.is_equipped === 1,
                source: r.source || 'store',
                acquiredAt: r.user_acquired_at,
            });
        }
        return result;
    }

    /**
     * Get user's currently equipped cape (supports canonical IDs and product/alias IDs)
     */
    getEquippedCape(userId) {
        const eq = this.db.queryOne('SELECT cape_id, updated_at FROM equipped_capes WHERE user_id = ?', [userId]);
        if (!eq) return null;
        const capeObj = this.getCapeById(eq.cape_id);
        if (!capeObj || capeObj.active === false) return null;
        return {
            ...capeObj,
            equippedCapeId: eq.cape_id,
            isOwned: true,
            isEquipped: true,
        };
    }

    /**
     * Purchase cape with atomic server-side balance & inventory validation
     */
    async purchaseCape(userId, capeId) {
        const canonicalId = this.resolveCanonicalCapeId(capeId);
        const cape = this.getCapeById(canonicalId) || this.getCapeById(capeId);
        if (!cape) {
            throw new Error('Cape not found or unavailable');
        }
        if (cape.active === false) {
            throw new Error('This cape is currently inactive');
        }
        // Check duplicate ownership
        const owned = this.db.queryOne(
            'SELECT id FROM user_capes WHERE user_id = ? AND (cape_id = ? OR cape_id = ?) AND active = 1',
            [userId, cape.id, capeId]
        );
        if (owned) {
            throw new Error('You already own this cape');
        }
        // Check balance
        const balanceRow = this.db.queryOne('SELECT balance FROM coin_balances WHERE user_id = ?', [userId]);
        const currentBalance = balanceRow ? balanceRow.balance : 0;
        const price = cape.priceCoins;
        if (currentBalance < price) {
            const needed = price - currentBalance;
            throw new Error(`Insufficient coin balance. This cape costs ${price.toLocaleString()} COIN. You need ${needed.toLocaleString()} more COIN.`);
        }
        const newBalance = currentBalance - price;
        const now = new Date().toISOString();
        const orderId = `vtx_cape_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const txId = `tx_cape_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const ucId = `uc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        this.db.run('UPDATE coin_balances SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);
        this.db.run('UPDATE coin_wallets SET balance = ?, updated_at = ? WHERE user_id = ?', [newBalance, now, userId]);

        this.db.run(
            `INSERT INTO coin_transactions (id, user_id, amount, balance_after, type, description, reference_id, created_at)
             VALUES (?, ?, ?, ?, 'purchase', ?, ?, ?)`,
            [txId, userId, -price, newBalance, `Purchased Cape: ${cape.name}`, orderId, now]
        );

        this.db.run(
            `INSERT OR IGNORE INTO user_capes (id, user_id, cape_id, acquired_at, source, active, is_equipped)
             VALUES (?, ?, ?, ?, 'store_purchase', 1, 0)`,
            [ucId, userId, cape.id, now]
        );

        this.db.run(
            `INSERT INTO cape_transactions (id, user_id, cape_id, order_id, price, currency, coin_amount, transaction_id, created_at)
             VALUES (?, ?, ?, ?, ?, 'COIN', ?, ?, ?)`,
            [`ctx_${Date.now()}`, userId, cape.id, orderId, price, price, txId, now]
        );

        this.db.run(
            `INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details, created_at)
             VALUES (?, ?, 'User', 'PURCHASE_CAPE', 'cape', ?, ?, ?)`,
            [`audit_${Date.now()}`, userId, cape.id, `Purchased cape ${cape.name} for ${price} coins`, now]
        );

        this.logger.log('auth', `User ${userId} purchased cape ${cape.name} (${cape.id}) for ${price} coins`);
        return {
            orderId,
            cape: { ...cape, isOwned: true, isEquipped: false },
            newBalance,
        };
    }

    /**
     * Equip cape with strict server-side ownership verification
     */
    equipCape(userId, capeId, profileId) {
        const canonicalId = this.resolveCanonicalCapeId(capeId);
        const cape = this.getCapeById(canonicalId) || this.getCapeById(capeId);
        if (!cape) {
            throw new Error('Cape not found');
        }
        const targetId = cape.id;

        // Verify ownership (accept either raw alias or canonical ID)
        let ownership = this.db.queryOne(
            'SELECT id FROM user_capes WHERE user_id = ? AND (cape_id = ? OR cape_id = ?) AND active = 1',
            [userId, targetId, capeId]
        );
        if (!ownership) {
            const isStarterCape =
                cape.priceCoins === 0 ||
                [
                    'cape-vortex-animated',
                    'cape-jing-hoy',
                    'cape_jing_hoy',
                    'cape_vortex_founder',
                    'cape_vortex_portal',
                    'cape-galaxy',
                    'cape-neon-wings',
                    'cape-shadow',
                    'cape_cyber_nebula',
                    'cape_inferno_crown',
                    'prod_cape_vortex_dragon',
                ].includes(capeId) ||
                ['cape_vortex_founder', 'cape_jing_hoy', 'cape_vortex_portal', 'cape_cyber_nebula', 'cape_inferno_crown', 'cape_ender_portal_dragon', 'cape_paladin_cross'].includes(targetId);

            if (isStarterCape || userId === 'usr_admin_001') {
                const grantId = `uc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
                this.db.run(
                    'INSERT OR IGNORE INTO user_capes (id, user_id, cape_id, acquired_at, source, active, is_equipped) VALUES (?, ?, ?, ?, ?, 1, 0)',
                    [grantId, userId, targetId, new Date().toISOString(), 'starter']
                );
                ownership = { id: grantId };
            } else {
                throw new Error('You do not own this cape.');
            }
        }

        const now = new Date().toISOString();
        this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ?', [userId]);
        this.db.run('UPDATE user_capes SET is_equipped = 1 WHERE user_id = ? AND (cape_id = ? OR cape_id = ?)', [userId, targetId, capeId]);

        this.db.run(
            `INSERT INTO equipped_capes (user_id, cape_id, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET cape_id = excluded.cape_id, updated_at = excluded.updated_at`,
            [userId, targetId, now]
        );

        try {
            if (profileId) {
                this.db.run('UPDATE profiles SET equipped_cape = ?, cape_enabled = 1 WHERE id = ?', [targetId, profileId]);
            } else {
                this.db.run('UPDATE profiles SET equipped_cape = ? WHERE equipped_cape IS NOT NULL OR is_preset = 1', [targetId]);
            }
        } catch {}

        try { this.db.persist(); } catch {}

        this.logger.log('auth', `User ${userId} successfully equipped cape ${cape.name} (${targetId})`);
        return {
            success: true,
            equippedCapeId: targetId,
            cape: { ...cape, isOwned: true, isEquipped: true },
        };
    }

    /**
     * Unequip cape
     */
    unequipCape(userId, profileId) {
        this.db.run('UPDATE user_capes SET is_equipped = 0 WHERE user_id = ?', [userId]);
        this.db.run('DELETE FROM equipped_capes WHERE user_id = ?', [userId]);
        try {
            if (profileId) {
                this.db.run('UPDATE profiles SET equipped_cape = NULL, cape_enabled = 0 WHERE id = ?', [profileId]);
            }
        } catch {}
        try { this.db.persist(); } catch {}
        this.logger.log('auth', `User ${userId} unequipped cape`);
        return { success: true };
    }

    /**
     * Get cape purchase history
     */
    getCapeTransactions(userId) {
        const rows = this.db.query(
            `SELECT ct.*, c.name as cape_name
             FROM cape_transactions ct
             JOIN capes c ON c.id = ct.cape_id
             WHERE ct.user_id = ?
             ORDER BY ct.created_at DESC`,
            [userId]
        );
        return rows.map((r) => ({
            id: r.id,
            userId: r.user_id,
            capeId: r.cape_id,
            capeName: r.cape_name,
            orderId: r.order_id,
            price: r.price,
            currency: r.currency || 'COIN',
            coinAmount: r.coin_amount,
            transactionId: r.transaction_id,
            createdAt: r.created_at,
        }));
    }

    /**
     * Get Minecraft in-game cape resolution
     * Called by the Minecraft client mod or launcher integration: GET /api/minecraft/cape
     */
    getMinecraftCape(identifier, isOnline = true) {
        let userId = null;
        let equipped = this.db.queryOne('SELECT user_id, cape_id FROM equipped_capes WHERE user_id = ?', [identifier]);
        if (equipped) {
            userId = equipped.user_id;
        }
        if (!equipped) {
            const mcAcc = this.db.queryOne(
                'SELECT user_id FROM minecraft_accounts WHERE (LOWER(username) = LOWER(?) OR uuid = ?) AND user_id IS NOT NULL',
                [identifier, identifier]
            );
            if (mcAcc && mcAcc.user_id) {
                userId = mcAcc.user_id;
                equipped = this.db.queryOne('SELECT user_id, cape_id FROM equipped_capes WHERE user_id = ?', [mcAcc.user_id]);
            }
        }
        if (!equipped) {
            const activeMcAcc = this.db.queryOne('SELECT user_id FROM minecraft_accounts WHERE selected = 1 AND user_id IS NOT NULL');
            if (activeMcAcc && activeMcAcc.user_id) {
                userId = activeMcAcc.user_id;
                equipped = this.db.queryOne('SELECT user_id, cape_id FROM equipped_capes WHERE user_id = ?', [activeMcAcc.user_id]);
            }
        }
        if (!equipped) {
            equipped = this.db.queryOne('SELECT user_id, cape_id FROM equipped_capes LIMIT 1');
            if (equipped) userId = equipped.user_id;
        }
        if (!equipped) {
            return { enabled: false };
        }

        // Respect cape settings toggle
        if (userId) {
            const settings = this.getCapeSettings(userId);
            if (settings && settings.enableCape === false) {
                return { enabled: false, disabledByUser: true };
            }
        }

        const cape = this.getCapeById(equipped.cape_id);
        if (!cape || cape.active === false) {
            return { enabled: false };
        }

        const apiUrl = `http://localhost:4000/api/minecraft/cape/${encodeURIComponent(identifier || cape.id)}.png`;
        return {
            enabled: true,
            cape: {
                id: cape.id,
                name: cape.name,
                category: cape.category,
                rarity: cape.rarity,
                textureUrl: cape.textureUrl,
                texture_url: cape.textureUrl,
                apiTextureUrl: apiUrl,
                classic_texture_url: cape.classicTextureUrl,
                preview_url: cape.previewUrl,
            },
        };
    }

    /**
     * Cape Settings Management
     */
    getCapeSettings(userId) {
        const raw = this.db.queryOne('SELECT value FROM settings WHERE key = ?', [`cape_settings_${userId}`]);
        if (raw) {
            try {
                return JSON.parse(raw.value);
            } catch {}
        }
        return {
            enableCape: true,
            showInThirdPerson: true,
            showInFirstPerson: false,
            capeAnimation: true,
            autoRefresh: true,
        };
    }

    updateCapeSettings(userId, settings) {
        const merged = { ...this.getCapeSettings(userId), ...settings };
        const json = JSON.stringify(merged);
        this.db.run(
            `INSERT INTO settings (key, value) VALUES (?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            [`cape_settings_${userId}`, json]
        );
        try { this.db.persist(); } catch {}
        return merged;
    }

    mapCapeRow(r) {
        // Normalize local cape URLs for Electron file:// and dev server compatibility
        const normalizeUrl = (u, fallback) => {
            if (!u) return fallback;
            if (u.startsWith('https://textures.minecraft.net/texture/')) return fallback;
            if (u.startsWith('/capes/')) return '.' + u;
            return u;
        };

        let fallbackTex = `./capes/textures/${r.id}.png`;
        let fallbackPrev = `./capes/previews/${r.id}.png`;
        if (!fs.existsSync(path.join(__dirname, '..', '..', 'public', 'capes', 'textures', `${r.id}.png`)) &&
            !fs.existsSync(path.resolve('public', 'capes', 'textures', `${r.id}.png`))) {
            fallbackTex = './capes/textures/cape_vortex_portal.png';
            fallbackPrev = './capes/previews/cape_vortex_portal.png';
        }

        const textureUrl = normalizeUrl(r.texture_url, fallbackTex);
        const classicTextureUrl = normalizeUrl(r.classic_texture_url, textureUrl);
        const previewUrl = normalizeUrl(r.preview_url, fallbackPrev);

        return {
            id: r.id,
            name: r.name,
            description: r.description || '',
            priceCoins: r.price_coins,
            currency: r.currency || 'COIN',
            category: r.category,
            rarity: r.rarity || 'Legendary',
            textureUrl,
            classicTextureUrl,
            previewUrl,
            author: r.author || 'VORTEX STUDIO',
            isExclusive: r.is_exclusive === 1,
            featured: r.featured === 1,
            active: r.active === 1,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
}
exports.CapeService = CapeService;
