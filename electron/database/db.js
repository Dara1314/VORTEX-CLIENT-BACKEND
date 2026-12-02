"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const sql_js_1 = __importDefault(require("sql.js"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
class DatabaseService {
    db = null;
    dbPath;
    isInitialized = false;
    constructor(customPath) {
        if (customPath) {
            this.dbPath = customPath;
        }
        else {
            const appData = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
            const baseDir = path_1.default.join(appData, 'VortexClient', 'data');
            if (!fs_1.default.existsSync(baseDir)) {
                fs_1.default.mkdirSync(baseDir, { recursive: true });
            }
            this.dbPath = path_1.default.join(baseDir, 'vortex.db');
        }
    }
    async init() {
        if (this.isInitialized && this.db)
            return;
        const SQL = await (0, sql_js_1.default)();
        const dbDir = path_1.default.dirname(this.dbPath);
        if (!fs_1.default.existsSync(dbDir)) {
            fs_1.default.mkdirSync(dbDir, { recursive: true });
        }
        if (fs_1.default.existsSync(this.dbPath)) {
            const fileBuffer = fs_1.default.readFileSync(this.dbPath);
            this.db = new SQL.Database(fileBuffer);
        }
        else {
            this.db = new SQL.Database();
        }
        this.runMigrations();
        this.seedDefaultData();
        this.persist();
        this.isInitialized = true;
    }
    persist() {
        if (!this.db)
            return;
        try {
            const data = this.db.export();
            const buffer = Buffer.from(data);
            fs_1.default.writeFileSync(this.dbPath, buffer);
        }
        catch (err) {
            console.error('Failed to persist SQLite database to disk:', err);
        }
    }
    run(sql, params = []) {
        if (!this.db)
            throw new Error('Database not initialized');
        this.db.run(sql, params);
        this.persist();
    }
    query(sql, params = []) {
        if (!this.db)
            throw new Error('Database not initialized');
        const stmt = this.db.prepare(sql);
        if (params.length > 0) {
            stmt.bind(params);
        }
        const results = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    }
    queryOne(sql, params = []) {
        const rows = this.query(sql, params);
        return rows.length > 0 ? rows[0] : null;
    }
    runMigrations() {
        if (!this.db)
            return;
        const schema = `
      -- Users & Authentication
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        coin_balance INTEGER NOT NULL DEFAULT 1000,
        mfa_secret TEXT,
        mfa_enabled INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS login_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        ip_address TEXT,
        device TEXT,
        status TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );

      -- Minecraft Accounts
      CREATE TABLE IF NOT EXISTS minecraft_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        uuid TEXT NOT NULL,
        username TEXT NOT NULL,
        avatar_url TEXT NOT NULL,
        skin_url TEXT,
        cape_url TEXT,
        account_type TEXT NOT NULL DEFAULT 'microsoft',
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        expires_at INTEGER NOT NULL,
        selected INTEGER NOT NULL DEFAULT 0,
        is_premium INTEGER NOT NULL DEFAULT 1,
        ownership_verified INTEGER NOT NULL DEFAULT 1,
        auth_status TEXT NOT NULL DEFAULT 'PREMIUM',
        last_verified_at TEXT
      );

      -- Profiles
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        minecraft_version TEXT NOT NULL,
        mod_loader TEXT NOT NULL DEFAULT 'vanilla',
        loader_version TEXT,
        icon TEXT,
        game_dir TEXT,
        java_path TEXT,
        min_ram INTEGER NOT NULL DEFAULT 2,
        max_ram INTEGER NOT NULL DEFAULT 4,
        jvm_arguments TEXT NOT NULL DEFAULT '-XX:+UseG1GC -Dsun.rmi.dgc.server.gcInterval=2147483646 -XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M',
        resolution_w INTEGER NOT NULL DEFAULT 1280,
        resolution_h INTEGER NOT NULL DEFAULT 720,
        fullscreen INTEGER NOT NULL DEFAULT 0,
        is_preset INTEGER NOT NULL DEFAULT 0,
        preset_type TEXT,
        created_at INTEGER NOT NULL,
        last_played INTEGER
      );

      -- Minecraft Versions
      CREATE TABLE IF NOT EXISTS minecraft_versions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        url TEXT,
        release_time TEXT,
        is_installed INTEGER NOT NULL DEFAULT 0,
        size_bytes INTEGER DEFAULT 0
      );

      -- Mods
      CREATE TABLE IF NOT EXISTS mods (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL,
        slug TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        categories TEXT,
        loaders TEXT,
        game_versions TEXT,
        icon_url TEXT,
        filename TEXT NOT NULL,
        is_enabled INTEGER NOT NULL DEFAULT 1,
        version_string TEXT,
        file_path TEXT NOT NULL,
        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
      );

      -- Mod Profiles
      CREATE TABLE IF NOT EXISTS mod_profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        icon TEXT,
        loader TEXT NOT NULL,
        mc_version TEXT NOT NULL,
        mods_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      -- Resource Packs
      CREATE TABLE IF NOT EXISTS resource_packs (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        icon_url TEXT,
        filename TEXT NOT NULL,
        is_enabled INTEGER NOT NULL DEFAULT 1,
        file_path TEXT NOT NULL,
        size_bytes INTEGER DEFAULT 0,
        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
      );

      -- Shaders
      CREATE TABLE IF NOT EXISTS shaders (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        icon_url TEXT,
        filename TEXT NOT NULL,
        is_enabled INTEGER NOT NULL DEFAULT 1,
        file_path TEXT NOT NULL,
        size_bytes INTEGER DEFAULT 0,
        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
      );

      -- Store & Products
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT,
        price_coins INTEGER NOT NULL,
        price_cash REAL DEFAULT 0,
        category TEXT NOT NULL,
        image_url TEXT NOT NULL,
        preview_url TEXT,
        asset_url TEXT,
        badge TEXT,
        stock INTEGER NOT NULL DEFAULT 999,
        max_stock INTEGER NOT NULL DEFAULT 999,
        item_type TEXT NOT NULL DEFAULT 'addon',
        features_json TEXT,
        tags_json TEXT,
        metadata_json TEXT,
        is_featured INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_limited INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT
      );

      -- User Digital Goods Ownership (Enforcing Non-Duplicate Ownership)
      CREATE TABLE IF NOT EXISTS user_products (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        purchased_price INTEGER NOT NULL DEFAULT 0,
        purchase_id TEXT,
        acquired_at TEXT NOT NULL,
        metadata_json TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        is_equipped INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, product_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      -- Product Purchases with Idempotency Key
      CREATE TABLE IF NOT EXISTS product_purchases (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        transaction_id TEXT NOT NULL,
        price_coins INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'COMPLETED',
        idempotency_key TEXT UNIQUE,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      -- Product Categories
      CREATE TABLE IF NOT EXISTS product_categories (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        icon TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      -- User Inventory Items (Accounts, Capes, Cosmetics, Ranks, Profiles, Addons)
      CREATE TABLE IF NOT EXISTS user_items (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        item_id TEXT,
        item_name TEXT,
        item_type TEXT NOT NULL,
        product_id TEXT,
        product_name TEXT,
        quantity INTEGER NOT NULL DEFAULT 1,
        source TEXT NOT NULL DEFAULT 'store',
        order_id TEXT,
        delivery_payload TEXT,
        metadata_json TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        active INTEGER NOT NULL DEFAULT 1,
        acquired_at TEXT NOT NULL,
        expires_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      -- Coin Wallets (Detailed Virtual Balance Ledger)
      CREATE TABLE IF NOT EXISTS coin_wallets (
        id TEXT PRIMARY KEY,
        user_id TEXT UNIQUE NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0,
        locked_balance INTEGER NOT NULL DEFAULT 0,
        total_deposited INTEGER NOT NULL DEFAULT 0,
        total_spent INTEGER NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'COIN',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      -- Account Marketplace Listings
      CREATE TABLE IF NOT EXISTS account_market_listings (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        edition TEXT NOT NULL DEFAULT 'Java Edition',
        account_type TEXT NOT NULL DEFAULT 'Full Access',
        java_username TEXT NOT NULL,
        account_status TEXT NOT NULL DEFAULT 'Verified',
        features_included TEXT NOT NULL,
        price_coins INTEGER NOT NULL,
        price_cash REAL DEFAULT 0,
        stock INTEGER NOT NULL DEFAULT 1,
        seller_name TEXT NOT NULL DEFAULT 'VORTEX OFFICIAL',
        seller_verified INTEGER NOT NULL DEFAULT 1,
        avatar_url TEXT NOT NULL,
        delivery_payload TEXT NOT NULL,
        is_sold INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      -- Digital Inventory / Secret Delivery Keys
      CREATE TABLE IF NOT EXISTS inventory (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL,
        item_type TEXT NOT NULL,
        sku TEXT NOT NULL,
        secret_data TEXT,
        is_delivered INTEGER NOT NULL DEFAULT 0,
        delivered_to_user_id TEXT,
        delivered_order_id TEXT,
        delivered_at TEXT,
        created_at TEXT NOT NULL
      );

      -- Real Payment Records (PENDING -> VERIFYING -> PAID -> DELIVERED / FAILED)
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        payment_method TEXT NOT NULL DEFAULT 'KHQR / ABA',
        provider TEXT NOT NULL DEFAULT 'cutluy',
        status TEXT NOT NULL DEFAULT 'PENDING',
        transaction_id TEXT,
        qr_string TEXT,
        checkout_url TEXT,
        metadata_json TEXT,
        created_at TEXT NOT NULL,
        verified_at TEXT,
        completed_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      -- Capes
      CREATE TABLE IF NOT EXISTS capes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        price_coins INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'COIN',
        category TEXT NOT NULL,
        rarity TEXT NOT NULL DEFAULT 'Legendary',
        texture_url TEXT NOT NULL,
        classic_texture_url TEXT,
        preview_url TEXT NOT NULL,
        author TEXT NOT NULL DEFAULT 'VORTEX STUDIO',
        is_exclusive INTEGER NOT NULL DEFAULT 0,
        featured INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT
      );

      CREATE TABLE IF NOT EXISTS user_capes (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        cape_id TEXT NOT NULL,
        acquired_at TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'store',
        active INTEGER NOT NULL DEFAULT 1,
        is_equipped INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, cape_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (cape_id) REFERENCES capes(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS equipped_capes (
        user_id TEXT PRIMARY KEY,
        cape_id TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (cape_id) REFERENCES capes(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS cape_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        cape_id TEXT NOT NULL,
        order_id TEXT NOT NULL,
        price REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'COIN',
        coin_amount INTEGER NOT NULL,
        transaction_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (cape_id) REFERENCES capes(id) ON DELETE CASCADE
      );

      -- Coin Balances & Immutable Ledger
      CREATE TABLE IF NOT EXISTS coin_balances (
        user_id TEXT PRIMARY KEY,
        balance INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS coin_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        order_id TEXT,
        payment_id TEXT,
        amount INTEGER NOT NULL,
        balance_before INTEGER,
        balance_after INTEGER NOT NULL,
        type TEXT NOT NULL,
        description TEXT NOT NULL,
        reference_id TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      -- Coin Packages (Section 5)
      CREATE TABLE IF NOT EXISTS coin_packages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        coin_amount INTEGER NOT NULL,
        price REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        badge TEXT,
        popular INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      -- Payment Orders (Section 23)
      CREATE TABLE IF NOT EXISTS payment_orders (
        id TEXT PRIMARY KEY,
        order_id TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL,
        package_id TEXT NOT NULL,
        coin_amount INTEGER NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        provider TEXT NOT NULL DEFAULT 'cutluy',
        provider_payment_id TEXT,
        reference_id TEXT NOT NULL,
        qr_string TEXT,
        checkout_url TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        expires_at TEXT,
        created_at TEXT NOT NULL,
        paid_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (package_id) REFERENCES coin_packages(id)
      );

      -- Payment Transactions (Section 23)
      CREATE TABLE IF NOT EXISTS payment_transactions (
        id TEXT PRIMARY KEY,
        payment_order_id TEXT NOT NULL,
        provider_transaction_id TEXT,
        provider TEXT NOT NULL DEFAULT 'cutluy',
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        status TEXT NOT NULL,
        approved_at TEXT,
        raw_reference TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (payment_order_id) REFERENCES payment_orders(id) ON DELETE CASCADE
      );

      -- Webhook Events (Replay Protection, Section 19)
      CREATE TABLE IF NOT EXISTS webhook_events (
        id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        payload TEXT NOT NULL,
        processed_at TEXT NOT NULL
      );

      -- Orders & Audit
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_id TEXT,
        user_id TEXT NOT NULL,
        total_coins INTEGER NOT NULL,
        amount_cash REAL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'DELIVERED',
        payment_method TEXT NOT NULL DEFAULT 'COIN',
        transaction_id TEXT,
        delivery_details TEXT,
        created_at TEXT NOT NULL,
        completed_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        price_coins INTEGER NOT NULL,
        item_type TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );

      -- Downloads
      CREATE TABLE IF NOT EXISTS downloads (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        progress INTEGER NOT NULL DEFAULT 0,
        downloaded_bytes INTEGER NOT NULL DEFAULT 0,
        total_bytes INTEGER NOT NULL DEFAULT 0,
        speed_bytes_sec INTEGER NOT NULL DEFAULT 0,
        eta_seconds INTEGER NOT NULL DEFAULT 0,
        error_msg TEXT,
        created_at TEXT NOT NULL
      );

      -- News & Announcements
      CREATE TABLE IF NOT EXISTS news (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        image_url TEXT NOT NULL,
        date TEXT NOT NULL,
        author TEXT NOT NULL
      );

      -- Notifications
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      -- Support Tickets
      CREATE TABLE IF NOT EXISTS support_tickets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        subject TEXT NOT NULL,
        category TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Open',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS support_messages (
        id TEXT PRIMARY KEY,
        ticket_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
      );

      -- Admin & Audit Logs
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        user_id TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL,
        granted_by TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT,
        actor_name TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT,
        details TEXT,
        ip_address TEXT,
        created_at TEXT NOT NULL
      );

      -- Servers
      CREATE TABLE IF NOT EXISTS servers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT NOT NULL,
        port INTEGER NOT NULL DEFAULT 25565,
        icon_url TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        motd TEXT,
        last_ping_ms INTEGER,
        last_players_online INTEGER,
        last_players_max INTEGER
      );

      -- Global Settings Key-Value
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `;
        this.db.run(schema);
        // Safe Alter Migrations for existing DB instances
        try {
            this.db.run('ALTER TABLE minecraft_accounts ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE minecraft_accounts ADD COLUMN ownership_verified INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run("ALTER TABLE minecraft_accounts ADD COLUMN auth_status TEXT NOT NULL DEFAULT 'PREMIUM'");
        }
        catch { }
        try {
            this.db.run('ALTER TABLE minecraft_accounts ADD COLUMN last_verified_at TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN currency TEXT NOT NULL DEFAULT "COIN"');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN rarity TEXT NOT NULL DEFAULT "Legendary"');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN classic_texture_url TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN featured INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN active INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE capes ADD COLUMN updated_at TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_capes ADD COLUMN source TEXT NOT NULL DEFAULT "store"');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_capes ADD COLUMN active INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE profiles ADD COLUMN cape_enabled INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE profiles ADD COLUMN equipped_cape TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN stock INTEGER NOT NULL DEFAULT 999');
        }
        catch { }
        try {
            this.db.run("ALTER TABLE products ADD COLUMN item_type TEXT NOT NULL DEFAULT 'addon'");
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN price_cash REAL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN features_json TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN is_limited INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN asset_url TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN tags_json TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN metadata_json TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN max_stock INTEGER NOT NULL DEFAULT 999');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE products ADD COLUMN updated_at TEXT');
        }
        catch { }
        try {
            this.db.run('CREATE TABLE IF NOT EXISTS user_products (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, purchased_price INTEGER NOT NULL DEFAULT 0, purchase_id TEXT, acquired_at TEXT NOT NULL, metadata_json TEXT, active INTEGER NOT NULL DEFAULT 1, is_equipped INTEGER NOT NULL DEFAULT 0, UNIQUE(user_id, product_id))');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_products ADD COLUMN purchased_price INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_products ADD COLUMN purchase_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_products ADD COLUMN metadata_json TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_products ADD COLUMN is_equipped INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE order_items ADD COLUMN product_name TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE order_items ADD COLUMN item_type TEXT');
        }
        catch { }
        try {
            this.db.run('CREATE TABLE IF NOT EXISTS product_purchases (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, user_id TEXT NOT NULL, product_id TEXT NOT NULL, transaction_id TEXT NOT NULL, price_coins INTEGER NOT NULL, status TEXT NOT NULL DEFAULT "COMPLETED", idempotency_key TEXT UNIQUE, created_at TEXT NOT NULL)');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE product_purchases ADD COLUMN order_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE product_purchases ADD COLUMN idempotency_key TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE product_purchases ADD COLUMN transaction_id TEXT');
        }
        catch { }
        try {
            this.db.run('CREATE TABLE IF NOT EXISTS product_categories (id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, description TEXT, icon TEXT, display_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE orders ADD COLUMN order_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE orders ADD COLUMN amount_cash REAL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run("ALTER TABLE orders ADD COLUMN payment_method TEXT DEFAULT 'COIN'");
        }
        catch { }
        try {
            this.db.run('ALTER TABLE orders ADD COLUMN transaction_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE orders ADD COLUMN delivery_details TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE orders ADD COLUMN completed_at TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN product_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN product_name TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN source TEXT NOT NULL DEFAULT "store"');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN order_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN delivery_payload TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE user_items ADD COLUMN active INTEGER NOT NULL DEFAULT 1');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_wallets ADD COLUMN locked_balance INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_wallets ADD COLUMN total_deposited INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_wallets ADD COLUMN total_spent INTEGER NOT NULL DEFAULT 0');
        }
        catch { }
        try {
            this.db.run("ALTER TABLE coin_wallets ADD COLUMN currency TEXT NOT NULL DEFAULT 'COIN'");
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_transactions ADD COLUMN order_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_transactions ADD COLUMN payment_id TEXT');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_transactions ADD COLUMN balance_before INTEGER');
        }
        catch { }
        try {
            this.db.run('ALTER TABLE coin_transactions ADD COLUMN reference_id TEXT');
        }
        catch { }
        // Ensure official capes, store products, and market listings exist on every run
        this.syncOfficialCapes();
        this.syncProductCategories();
        this.syncStoreProducts();
        this.syncAccountMarketListings();
        this.syncCoinWallets();
    }
    syncProductCategories() {
        if (!this.db) return;
        const now = new Date().toISOString();
        const categories = [
            { id: 'cat_featured', slug: 'featured', name: 'Featured', description: 'Curated top-tier cosmetics, packs and exclusive releases', icon: 'Sparkles', display_order: 0 },
            { id: 'cat_capes', slug: 'capes', name: 'Capes', description: 'Official animated, HD, and classic multiplayer capes', icon: 'Shield', display_order: 1 },
            { id: 'cat_pets', slug: 'pets', name: 'Pets', description: 'Interactive 3D familiars and companion creatures', icon: 'Heart', display_order: 2 },
            { id: 'cat_cosmetics', slug: 'cosmetics', name: 'Cosmetics', description: '3D animated wings, halos, and wearable head accessories', icon: 'Palette', display_order: 3 },
            { id: 'cat_particles', slug: 'particles', name: 'Particles', description: 'Aura particle rings, trailing cosmic dust, and footsteps', icon: 'Zap', display_order: 4 },
            { id: 'cat_names', slug: 'names', name: 'Name Effects', description: 'Animated Chroma RGB, glowing nametags and chat prefixes', icon: 'Type', display_order: 5 },
            { id: 'cat_bundles', slug: 'bundles', name: 'Bundles', description: 'Discounted multi-item collections with bonus coin packs', icon: 'Package', display_order: 6 },
            { id: 'cat_premium', slug: 'premium', name: 'Premium', description: 'Lifetime VIP and MVP+ memberships with exclusive perks', icon: 'Crown', display_order: 7 },
        ];
        for (const c of categories) {
            const exists = this.queryOne('SELECT id FROM product_categories WHERE slug = ?', [c.slug]);
            if (exists) {
                this.run('UPDATE product_categories SET name = ?, description = ?, icon = ?, display_order = ? WHERE slug = ?', [c.name, c.description, c.icon, c.display_order, c.slug]);
            } else {
                this.run('INSERT INTO product_categories (id, slug, name, description, icon, display_order, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)', [c.id, c.slug, c.name, c.description, c.icon, c.display_order, now]);
            }
        }
    }
    syncCoinWallets() {
        if (!this.db)
            return;
        const now = new Date().toISOString();
        // Mirror coin_balances into coin_wallets
        const balances = this.query('SELECT user_id, balance FROM coin_balances');
        for (const b of balances) {
            const existing = this.queryOne('SELECT id FROM coin_wallets WHERE user_id = ?', [b.user_id]);
            if (existing) {
                this.run('UPDATE coin_wallets SET balance = ?, updated_at = ? WHERE user_id = ?', [b.balance, now, b.user_id]);
            }
            else {
                this.run(`INSERT INTO coin_wallets (id, user_id, balance, locked_balance, total_deposited, total_spent, currency, created_at, updated_at)
           VALUES (?, ?, ?, 0, ?, 0, 'COIN', ?, ?)`, ['wallet_' + b.user_id, b.user_id, b.balance, b.balance, now, now]);
            }
        }
    }
    syncOfficialCapes() {
        if (!this.db)
            return;
        const now = new Date().toISOString();
        const officialCapes = [
            {
                id: 'cape_vortex_founder',
                name: 'VORTEX Founder Cape',
                description: 'The prestigious official VORTEX CLIENT Founder Cape with cosmic spiral galaxy energy and cyber neon borders.',
                price_coins: 100000,
                category: 'Vortex',
                rarity: 'Mythic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_vortex_portal',
                name: 'Vortex Nebula Portal',
                description: 'An infinite hyper-dimensional swirling rift through the neon cosmos, pulsing with deep ultraviolet radiance.',
                price_coins: 50000,
                category: 'Vortex',
                rarity: 'Legendary',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_inferno_crown',
                name: 'Inferno Crown Cape',
                description: 'Mythic Infernal Flame cape forged with a radiant golden crown emblem and blazing nether fire trails.',
                price_coins: 35000,
                category: 'Vortex',
                rarity: 'Mythic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_cyber_nebula',
                name: 'Cyber Nebula Grid',
                description: 'Deep space cosmic grid texture glowing with celestial starlight particles and ancient cyan cybernetics.',
                price_coins: 28000,
                category: 'Gaming',
                rarity: 'Legendary',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_stellar_rocket',
                name: 'Stellar Orbit Rocket',
                description: 'Retro-futuristic rocket booster rocketing across the dark lunar crescent and galactic star clusters.',
                price_coins: 22000,
                category: 'Gaming',
                rarity: 'Epic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_neon_crest',
                name: 'Neon Cyber Crest',
                description: 'Razor-sharp cybernetic N crest radiating pure cyan neon energy across an encrypted dark digital canvas.',
                price_coins: 26000,
                category: 'Limited',
                rarity: 'Legendary',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_barber_elite',
                name: 'Barber Elite Heritage',
                description: 'Legendary crimson barber parlor emblem with vintage hydraulic chair, polished shears, and spinning spiral poles.',
                price_coins: 30000,
                category: 'Event',
                rarity: 'Legendary',
                featured: 0,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_ender_portal_dragon',
                name: 'Ender Portal Dragon Cape',
                description: 'Crimson End dimension cape crowned by an Eye of Ender floating above a crying-obsidian portal and the Ender Dragon.',
                price_coins: 45000,
                category: 'Exclusive',
                rarity: 'Mythic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_paladin_cross',
                name: 'Paladin Sovereign Cross Cape',
                description: 'Royal gold & sapphire knight cape featuring a sacred metallic silver cross inset with a dark obsidian gem.',
                price_coins: 40000,
                category: 'Premium',
                rarity: 'Mythic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_jing_hoy',
                name: 'Jing Hoy Golden Dragon',
                description: 'Imperial emerald Chinese dragon coiled amidst golden cloud wisps, good fortune sparks, and celestial jade borders.',
                price_coins: 32000,
                category: 'Seasonal',
                rarity: 'Mythic',
                featured: 1,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_kira_katana',
                name: 'Kira Blood Katana',
                description: 'Crimson blood moon with obsidian raven wings piercing a master katana. For fearsome PvP champions.',
                price_coins: 60000,
                category: 'Premium',
                rarity: 'Legendary',
                featured: 0,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_luffy_pirate',
                name: 'Luffy Straw Hat Emperor',
                description: 'Legendary straw hat pirate warrior ready to conquer the grand seas. Unleash fearless boundless ambition.',
                price_coins: 45000,
                category: 'Gaming',
                rarity: 'Epic',
                featured: 0,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_nmc_cyber',
                name: 'NMC Cyber Neon City',
                description: 'High-voltage hexagonal neon skyscraper silhouette from New Minecraft City under electric starlight.',
                price_coins: 40000,
                category: 'Limited',
                rarity: 'Epic',
                featured: 0,
                author: 'VORTEX STUDIO'
            },
            {
                id: 'cape_mazer_smp',
                name: 'Mazer SMP Labyrinth',
                description: 'Galactic labyrinth core pulsing with interdimensional cyan starlight. Exclusive official SMP event insignia.',
                price_coins: 35000,
                category: 'Event',
                rarity: 'Rare',
                featured: 0,
                author: 'VORTEX STUDIO'
            }
        ];
        for (const c of officialCapes) {
            const exists = this.queryOne('SELECT id FROM capes WHERE id = ?', [c.id]);
            const textureUrl = `/capes/textures/${c.id}.png`;
            const classicUrl = `/capes/textures/${c.id}_classic.png`;
            const previewUrl = `/capes/previews/${c.id}.png`;
            if (exists) {
                this.run(`UPDATE capes 
           SET name = ?, description = ?, price_coins = ?, category = ?, rarity = ?, 
               texture_url = ?, classic_texture_url = ?, preview_url = ?, author = ?, 
               featured = ?, active = 1, updated_at = ?
           WHERE id = ?`, [c.name, c.description, c.price_coins, c.category, c.rarity, textureUrl, classicUrl, previewUrl, c.author, c.featured, now, c.id]);
            }
            else {
                this.run(`INSERT INTO capes (id, name, description, price_coins, currency, category, rarity, texture_url, classic_texture_url, preview_url, author, is_exclusive, featured, active, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'COIN', ?, ?, ?, ?, ?, ?, 1, ?, 1, ?, ?)`, [c.id, c.name, c.description, c.price_coins, c.category, c.rarity, textureUrl, classicUrl, previewUrl, c.author, c.featured, now, now]);
            }
        }
    }
    syncStoreProducts() {
        if (!this.db)
            return;
        const now = new Date().toISOString();
        const allProducts = [
            // Minecraft Accounts Category
            {
                id: 'prod_acc_java_full',
                name: 'Full Access Minecraft Java & Bedrock',
                slug: 'full-access-minecraft-java',
                description: '100% Full Access official Microsoft migrated account. Clean bans on Hypixel & major networks, email changeable, username changeable.',
                price_coins: 150000,
                price_cash: 18.99,
                category: 'accounts',
                image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&q=80',
                badge: 'BESTSELLER',
                stock: 24,
                item_type: 'account',
                features_json: JSON.stringify(['Full Microsoft Access', 'Java & Bedrock Edition', 'Clean Hypixel Bans', 'Changeable Email & Name', 'Instant Auto-Delivery']),
                is_featured: 1
            },
            {
                id: 'prod_acc_hypixel_mvp',
                name: 'Hypixel MVP+ Ranked Java Account',
                slug: 'hypixel-mvp-plus-account',
                description: 'Official Java account with permanent Hypixel MVP+ rank. Network level 85+, 3,500+ Bedwars wins, exclusive cosmetics and particle cloaks.',
                price_coins: 220000,
                price_cash: 26.99,
                category: 'accounts',
                image_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=500&q=80',
                badge: 'MVP+ RANKED',
                stock: 9,
                item_type: 'account',
                features_json: JSON.stringify(['Permanent MVP+ Rank', 'Level 85+ Bedwars Stats', 'Full Access Credentials', 'Instant Auto-Delivery', 'Warranty Protected']),
                is_featured: 1
            },
            {
                id: 'prod_acc_optifine_cape',
                name: 'Java Account + Official OptiFine Cape',
                slug: 'optifine-cape-account',
                description: 'Full Access Java Edition account paired with an official donor OptiFine cape. Change cape design & color anytime via OptiFine portal.',
                price_coins: 135000,
                price_cash: 16.99,
                category: 'accounts',
                image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500&q=80',
                badge: 'OPTIFINE CAPE',
                stock: 14,
                item_type: 'account',
                features_json: JSON.stringify(['Official OptiFine Cape', 'Customizable Cape Color', 'Full Email Access', 'Minecraft Java Edition', 'Zero Ban History']),
                is_featured: 0
            },
            {
                id: 'prod_acc_og_name',
                name: 'Ultra Rare 3-Letter OG Username "V6X"',
                slug: 'og-3letter-v6x-account',
                description: 'Extremely rare clean 3-character legacy handle account. Verified clean migration, lifetime prestigious status symbol in all servers.',
                price_coins: 350000,
                price_cash: 45.00,
                category: 'accounts',
                image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80',
                badge: 'OG RARE',
                stock: 3,
                item_type: 'account',
                features_json: JSON.stringify(['Rare 3-Letter Username: V6X', 'Prestigious Legacy Handle', 'Full Email & Security Access', 'Lifetime Ban-Free Record']),
                is_featured: 1
            },
            // Capes Category
            {
                id: 'prod_cape_founder_pass',
                name: 'VORTEX Founder Sovereign Cape Pack',
                slug: 'vortex-founder-cape-pack',
                description: 'Unlocks the official animated Founder Cape + exclusive celestial particle aura in multiplayer servers.',
                price_coins: 100000,
                price_cash: 12.50,
                category: 'capes',
                image_url: '/capes/previews/cape_vortex_founder.png',
                badge: 'MYTHIC',
                stock: 999,
                item_type: 'cape',
                features_json: JSON.stringify(['HD 512x256 Texture', 'Classic 64x32 Support', 'Multiplayer Visible', 'VORTEX Agent Compatible']),
                is_featured: 1
            },
            {
                id: 'prod_cape_inferno',
                name: 'Inferno Crown Flame Cape',
                slug: 'inferno-crown-cape',
                description: 'Mythic Infernal Flame cape forged with a radiant golden crown emblem and blazing nether fire trails.',
                price_coins: 35000,
                price_cash: 4.50,
                category: 'capes',
                image_url: '/capes/previews/cape_inferno_crown.png',
                badge: 'HOT',
                stock: 999,
                item_type: 'cape',
                features_json: JSON.stringify(['Blazing Nether Flames', 'Golden Crown Crest', '3D Realtime Wave Physics', 'Instant Equip']),
                is_featured: 1
            },
            // Cosmetics Category
            {
                id: 'prod_cosmetic_wings',
                name: 'Holographic Dragon Wings',
                slug: 'holographic-dragon-wings',
                description: 'Fluid 3D holographic mechanical dragon wings visible in third-person view for all Vortex Client users.',
                price_coins: 75000,
                price_cash: 9.99,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80',
                badge: '3D COSMETIC',
                stock: 999,
                item_type: 'cosmetic',
                features_json: JSON.stringify(['Animated Wing Flaps', 'Dynamic Particle Glow', 'Client Sync', 'Custom Wing Color']),
                is_featured: 1
            },
            {
                id: 'prod_cosmetic_bandana',
                name: 'Neon Cyber Bandana',
                slug: 'neon-cyber-bandana',
                description: 'Glowing purple cybernetic head accessory with dynamic luminescence responding to player movement.',
                price_coins: 20000,
                price_cash: 2.99,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=500&q=80',
                badge: 'NEW',
                stock: 999,
                item_type: 'cosmetic',
                features_json: JSON.stringify(['Glowing Luminescence', 'Matches Dark Skin', 'Toggled via Mod Menu']),
                is_featured: 0
            },
            {
                id: 'prod_cosmetic_aura',
                name: 'Dark Matter Particle Aura',
                slug: 'dark-matter-particle-aura',
                description: 'Surrounds your player avatar with swirling deep violet vortex particles and cosmic star dust trails.',
                price_coins: 45000,
                price_cash: 5.99,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80',
                badge: 'AURA',
                stock: 999,
                item_type: 'cosmetic',
                features_json: JSON.stringify(['Persistent Particle Trails', 'Customizable Density', 'Zero FPS Impact']),
                is_featured: 0
            },
            // Ranks Category
            {
                id: 'prod_rank_vip',
                name: 'VORTEX VIP Lifetime Rank',
                slug: 'vortex-vip-lifetime-rank',
                description: 'Unlocks custom launcher animated neon backgrounds, priority cloud downloads, and exclusive Discord VIP rank.',
                price_coins: 100000,
                price_cash: 12.00,
                category: 'ranks',
                image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
                badge: 'VIP LIFETIME',
                stock: 999,
                item_type: 'rank',
                features_json: JSON.stringify(['Glowing VIP Tag', 'Priority Cloud Mirrors', 'Animated Backgrounds', 'Discord Role']),
                is_featured: 1
            },
            {
                id: 'prod_rank_mvp',
                name: 'VORTEX MVP+ Tier Lifetime',
                slug: 'vortex-mvp-tier-lifetime',
                description: 'All VIP perks + unlimited custom cape uploads, priority server queuing, and early access to all beta mods.',
                price_coins: 200000,
                price_cash: 24.00,
                category: 'ranks',
                image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80',
                badge: 'MVP+ ELITE',
                stock: 999,
                item_type: 'rank',
                features_json: JSON.stringify(['Unlimited Cape Uploads', 'All VIP Perks Included', 'Beta Launcher Channels', 'Direct Dev Support']),
                is_featured: 1
            },
            // Coins Category (Virtual packages)
            {
                id: 'prod_coin_100',
                name: '100 VORTEX Coins Pack',
                slug: '100-vortex-coins-pack',
                description: 'Quick top-up pack for small cosmetic upgrades and server unlocks.',
                price_coins: 100,
                price_cash: 0.99,
                category: 'coins',
                image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=500&q=80',
                badge: 'MINI',
                stock: 9999,
                item_type: 'coins',
                features_json: JSON.stringify(['Instant Crediting', 'KHQR / ABA Supported', 'Zero Fees']),
                is_featured: 0
            },
            {
                id: 'prod_coin_500',
                name: '500 VORTEX Coins Pack',
                slug: '500-vortex-coins-pack',
                description: 'Great starter coin package for custom capes and accessories.',
                price_coins: 500,
                price_cash: 3.99,
                category: 'coins',
                image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=500&q=80',
                badge: 'STARTER',
                stock: 9999,
                item_type: 'coins',
                features_json: JSON.stringify(['Instant Crediting', 'KHQR / ABA Supported', 'Zero Fees']),
                is_featured: 0
            },
            {
                id: 'prod_coin_1000',
                name: '1,000 VORTEX Coins Pack',
                slug: '1000-vortex-coins-pack',
                description: 'Standard gamer pack. Top up your wallet to unlock premium skins and ranks.',
                price_coins: 1000,
                price_cash: 7.99,
                category: 'coins',
                image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=500&q=80',
                badge: 'POPULAR',
                stock: 9999,
                item_type: 'coins',
                features_json: JSON.stringify(['Instant Crediting', '+5% Coin Bonus Included', 'Zero Fees']),
                is_featured: 1
            },
            {
                id: 'prod_coin_5000',
                name: '5,000 VORTEX Coins Pack',
                slug: '5000-vortex-coins-pack',
                description: 'Pro coin pack with a bonus allocation for premium add-ons.',
                price_coins: 5000,
                price_cash: 34.99,
                category: 'coins',
                image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=500&q=80',
                badge: 'BEST VALUE',
                stock: 9999,
                item_type: 'coins',
                features_json: JSON.stringify(['Instant Crediting', '+15% Coin Bonus Included', 'Zero Fees']),
                is_featured: 1
            },
            // Game Profiles Category
            {
                id: 'prod_prof_pvp_ultra',
                name: 'Ultra PvP 1.20.1 Game Profile Pack',
                slug: 'ultra-pvp-game-profile',
                description: 'Pro PvP preconfigured environment: 300+ FPS Sodium setup, minimal input delay, custom crosshair, and reach display.',
                price_coins: 25000,
                price_cash: 3.50,
                category: 'profiles',
                image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&q=80',
                badge: '300+ FPS',
                stock: 999,
                item_type: 'profile',
                features_json: JSON.stringify(['1-Click Profile Import', 'Minimal Input Latency', 'Pre-tuned JVM Flags', 'Sodium + Lithium Optimized']),
                is_featured: 1
            },
            {
                id: 'prod_prof_rtx_shaders',
                name: '4K Raytracing Shaders Pack',
                slug: '4k-raytracing-shaders-pack',
                description: 'Cinema-grade raytraced lighting pack tuned for RTX GPUs. Stunning water reflections, volumetric god rays, and realistic shadows.',
                price_coins: 30000,
                price_cash: 4.00,
                category: 'profiles',
                image_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&q=80',
                badge: 'RAYTRACING',
                stock: 999,
                item_type: 'profile',
                features_json: JSON.stringify(['Iris Shaders Optimized', 'Volumetric Lighting', 'Water Refraction Physics', 'PBR Resource Integration']),
                is_featured: 0
            },
            // Premium Add-ons Category
            {
                id: 'prod_addon_turbo_dl',
                name: 'Turbo Downloader Engine Add-on',
                slug: 'turbo-downloader-addon',
                description: 'Expands downloader capabilities to 10 parallel high-speed chunk streams with automated corrupted block healing.',
                price_coins: 40000,
                price_cash: 5.00,
                category: 'addons',
                image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80',
                badge: 'TURBO',
                stock: 999,
                item_type: 'addon',
                features_json: JSON.stringify(['10x Concurrent Streams', 'Zero Timeout Retries', 'Automatic Modpack Healing', 'Lifetime License']),
                is_featured: 1
            },
            {
                id: 'prod_addon_cloud_sync',
                name: 'Cloud Profile & Waypoints Sync',
                slug: 'cloud-profile-waypoints-sync',
                description: 'Seamless cloud backup and synchronization for your Minecraft worlds, waypoints, minimap markers, and mod profiles.',
                price_coins: 35000,
                price_cash: 4.50,
                category: 'addons',
                image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
                badge: 'CLOUD SYNC',
                stock: 999,
                item_type: 'addon',
                features_json: JSON.stringify(['Cross-Device Synchronization', 'Automated Daily Backups', 'Encrypted Cloud Storage', 'Restore Anytime']),
                is_featured: 0
            },
            // ================= OFFICIAL VORTEX STORE CATALOG =================
            // Capes Category
            {
                id: 'prod_cape_vortex_dragon',
                name: 'VORTEX DRAGON CAPE',
                slug: 'vortex-dragon-cape',
                description: 'Exclusive animated cape forged with swirling cosmic dragon essence, glowing golden stars, and dark obsidian borders.',
                price_coins: 25000,
                price_cash: 9.99,
                category: 'capes',
                image_url: 'https://assets.vortexclient.net/capes/vortex-animated.png',
                preview_url: 'https://assets.vortexclient.net/capes/vortex-animated.png',
                asset_url: 'https://assets.vortexclient.net/capes/vortex-animated.png',
                badge: 'ANIMATED',
                stock: 999,
                item_type: 'cape',
                tags_json: JSON.stringify(['cape', 'dragon', 'animated', 'cosmic', 'featured']),
                features_json: JSON.stringify(['Animated Dragon S-Curve', 'Twinkling Star Sparkles', 'HD & Classic Resolution Support', 'Active in all Multiplayer Servers']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_cape_jing_hoy',
                name: 'JING HOY DRAGON CAPE',
                slug: 'jing-hoy-dragon-cape',
                description: 'Legendary imperial dragon cape featuring ornate dark green borders, golden swirling dragon S-crest, with pixelated "JING" & "HOY" lettering.',
                price_coins: 35000,
                price_cash: 14.99,
                category: 'capes',
                image_url: 'https://assets.vortexclient.net/capes/jing-hoy.png',
                preview_url: 'https://assets.vortexclient.net/capes/jing-hoy.png',
                asset_url: 'https://assets.vortexclient.net/capes/jing-hoy.png',
                badge: 'EXCLUSIVE',
                stock: 500,
                item_type: 'cape',
                tags_json: JSON.stringify(['cape', 'jing-hoy', 'dragon', 'imperial', 'featured']),
                features_json: JSON.stringify(['Iconic JING & HOY Lettering', 'Golden Dragon Embellishments', 'In-Game Title Screen 2.0 Cape', 'Physics Wave Engine']),
                is_featured: 1,
                is_limited: 1
            },
            {
                id: 'prod_cape_galaxy_void',
                name: 'Galaxy Void Cape',
                slug: 'galaxy-void-cape',
                description: 'Deep space cosmic dust swirls with iridescent purple nebulae.',
                price_coins: 15000,
                price_cash: 5.99,
                category: 'capes',
                image_url: 'https://assets.vortexclient.net/capes/galaxy.png',
                preview_url: 'https://assets.vortexclient.net/capes/galaxy.png',
                asset_url: 'https://assets.vortexclient.net/capes/galaxy.png',
                badge: 'EPIC',
                stock: 999,
                item_type: 'cape',
                tags_json: JSON.stringify(['cape', 'galaxy', 'space']),
                features_json: JSON.stringify(['Deep Cosmic Pattern', 'Subtle Color Shifting', 'Multiplayer Sync']),
                is_featured: 0,
                is_limited: 0
            },
            // Pets Category
            {
                id: 'prod_pet_mini_ender_dragon',
                name: 'Mini Ender Dragon Companion',
                slug: 'mini-ender-dragon-companion',
                description: 'Miniature baby Ender Dragon that hovers beside you with animated purple wings and breathing tiny violet particles.',
                price_coins: 30000,
                price_cash: 11.99,
                category: 'pets',
                image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80',
                badge: '3D PET',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'dragon', 'companion', '3d']),
                features_json: JSON.stringify(['3D Animated Wings', 'Follows Player in Third-Person', 'Toggable Sound Effects', 'Zero Client Lag']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_cyber_hound',
                name: 'Cyber Hound Familiar',
                slug: 'cyber-hound-familiar',
                description: 'Sleek mechanical wolf with glowing neon purple LED visor and responsive walking animations.',
                price_coins: 22000,
                price_cash: 8.99,
                category: 'pets',
                image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80',
                badge: 'CYBER',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'wolf', 'cyber', 'companion']),
                features_json: JSON.stringify(['Cyber Visor Lighting', 'Interactive Idle Emotes', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_fox',
                name: 'Orange Fox Companion',
                slug: 'orange-fox-companion',
                description: 'Playful isometric Minecraft forest fox companion with fluffy white-tipped tail.',
                price_coins: 18000,
                price_cash: 6.99,
                category: 'pets',
                image_url: './pets/pet_fox.png',
                preview_url: './pets/pet_fox.png',
                badge: 'POPULAR',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'fox', 'companion']),
                features_json: JSON.stringify(['Sleeps When Idle', 'Follows Player Steps', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_ferret',
                name: 'Ferret Companion',
                slug: 'ferret-companion',
                description: 'Mischievous acrobatic Minecraft Dungeons ferret that darts happily beside you.',
                price_coins: 12000,
                price_cash: 4.99,
                category: 'pets',
                image_url: './pets/pet_ferret.png',
                preview_url: './pets/pet_ferret.png',
                badge: 'DUNGEONS',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'ferret', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Sprint Play Animation', 'Low Client Impact', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_hedgehog',
                name: 'Hedgehog Companion',
                slug: 'hedgehog-companion',
                description: 'Adorable spiky woodland hedgehog friend from Minecraft Dungeons.',
                price_coins: 14000,
                price_cash: 5.50,
                category: 'pets',
                image_url: './pets/pet_hedgehog.png',
                preview_url: './pets/pet_hedgehog.png',
                badge: 'CUTE',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'hedgehog', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Curl Roll Emote', 'Cute Sound FX', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_mole',
                name: 'Mole Companion',
                slug: 'mole-companion',
                description: 'Hardworking underground digging mole with pink star-nosed snout.',
                price_coins: 12000,
                price_cash: 4.99,
                category: 'pets',
                image_url: './pets/pet_mole.png',
                preview_url: './pets/pet_mole.png',
                badge: 'DUNGEONS',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'mole', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Tunnel Dig Animation', 'Cave Buddy', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_raccoon',
                name: 'Raccoon Companion',
                slug: 'raccoon-companion',
                description: 'Clever masked bandit raccoon with striped tail from Minecraft Dungeons.',
                price_coins: 15000,
                price_cash: 5.99,
                category: 'pets',
                image_url: './pets/pet_raccoon.png',
                preview_url: './pets/pet_raccoon.png',
                badge: 'FAN FAVORITE',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'raccoon', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Playful Pounce', 'Chest Curious Emote', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_red_panda',
                name: 'Red Panda Companion',
                slug: 'red-panda-companion',
                description: 'Fluffy crimson-and-white striped Red Panda companion from Bamboo Jungle.',
                price_coins: 20000,
                price_cash: 7.99,
                category: 'pets',
                image_url: './pets/pet_red_panda.png',
                preview_url: './pets/pet_red_panda.png',
                badge: 'LEGENDARY PET',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'red_panda', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Standing Wave Emote', 'Fluffy Tail Sway', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_skunk',
                name: 'Skunk Companion',
                slug: 'skunk-companion',
                description: 'Bold monochrome black-and-white woodland skunk with fluffy raised tail.',
                price_coins: 11000,
                price_cash: 4.50,
                category: 'pets',
                image_url: './pets/pet_skunk.png',
                preview_url: './pets/pet_skunk.png',
                badge: 'DUNGEONS',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'skunk', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Tail Flick Emote', 'Lightweight Mesh', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_duck',
                name: 'Mallard Duck Companion',
                slug: 'mallard-duck-companion',
                description: 'Cheerful emerald-headed mallard duck that waddles everywhere you go.',
                price_coins: 15000,
                price_cash: 5.99,
                category: 'pets',
                image_url: './pets/pet_duck.png',
                preview_url: './pets/pet_duck.png',
                badge: 'CLASSIC',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'duck', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Wing Flap & Quack', 'Water Swim Ready', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_penguin',
                name: 'Penguin Companion',
                slug: 'penguin-companion',
                description: 'Charming royal rockhopper & emperor penguin duo from Frosty Fjords.',
                price_coins: 22000,
                price_cash: 8.99,
                category: 'pets',
                image_url: './pets/pet_penguin.png',
                preview_url: './pets/pet_penguin.png',
                badge: 'FROST EDITION',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'penguin', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Belly Slide on Ice', 'Waddle Animation', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_toucan',
                name: 'Toucan Companion',
                slug: 'toucan-companion',
                description: 'Vibrant tropical toucan with colorful beak that soars near your shoulder.',
                price_coins: 17000,
                price_cash: 6.50,
                category: 'pets',
                image_url: './pets/pet_toucan.png',
                preview_url: './pets/pet_toucan.png',
                badge: 'TROPICAL',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'toucan', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Shoulder Perch & Flight', 'Color Beak Sheen', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            {
                id: 'prod_pet_raven',
                name: 'Raven Companion',
                slug: 'raven-companion',
                description: 'Mysterious obsidian-feathered raven familiar that glides silently behind you.',
                price_coins: 24000,
                price_cash: 9.50,
                category: 'pets',
                image_url: './pets/pet_raven.png',
                preview_url: './pets/pet_raven.png',
                badge: 'DARK MYTHIC',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'raven', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Gliding Wing Physics', 'Shadow Feather Trail', 'Multiplayer Visible']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_pet_clam',
                name: 'Pearl Clam Companion',
                slug: 'pearl-clam-companion',
                description: 'Oceanic golden scallop clam companion that hops alongside you near shorelines.',
                price_coins: 14000,
                price_cash: 5.50,
                category: 'pets',
                image_url: './pets/pet_clam.png',
                preview_url: './pets/pet_clam.png',
                badge: 'OCEANIC',
                stock: 999,
                item_type: 'pet',
                tags_json: JSON.stringify(['pet', 'clam', 'dungeons', 'companion']),
                features_json: JSON.stringify(['Shell Snap Animation', 'Bubble Trail', 'Multiplayer Visible']),
                is_featured: 0,
                is_limited: 0
            },
            // Cosmetics Category
            {
                id: 'prod_cosmetic_void_wings',
                name: 'Nebula Dragon Wings',
                slug: 'nebula-dragon-wings',
                description: 'Expansive articulated cosmic wings with dynamic fluttering and neon particle trailing.',
                price_coins: 25000,
                price_cash: 9.99,
                category: 'cosmetics',
                image_url: 'https://assets.vortexclient.net/capes/neon-wings.png',
                preview_url: 'https://assets.vortexclient.net/capes/neon-wings.png',
                badge: 'MYTHIC',
                stock: 999,
                item_type: 'cosmetic',
                tags_json: JSON.stringify(['cosmetic', 'wings', '3d', 'featured']),
                features_json: JSON.stringify(['Third-Person 3D Articulation', 'Custom Color Shifting', 'Sprint Flutter Effects']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_cosmetic_halo',
                name: 'Angelic Void Halo',
                slug: 'angelic-void-halo',
                description: 'Floating neon purple ring above your player head with gentle levitation physics.',
                price_coins: 16000,
                price_cash: 6.50,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=500&q=80',
                badge: 'HEADWEAR',
                stock: 999,
                item_type: 'cosmetic',
                tags_json: JSON.stringify(['cosmetic', 'halo', 'head']),
                features_json: JSON.stringify(['Floating Physics Animation', 'Soft Radiant Bloom', 'Zero Clipping']),
                is_featured: 0,
                is_limited: 0
            },
            // Particles Category
            {
                id: 'prod_part_dark_matter_v2',
                name: 'Dark Matter Particle Aura',
                slug: 'dark-matter-particle-aura-v2',
                description: 'Surrounds your player avatar with swirling deep violet vortex particles and cosmic star dust trails.',
                price_coins: 18000,
                price_cash: 6.99,
                category: 'particles',
                image_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80',
                badge: 'AURA',
                stock: 999,
                item_type: 'particle',
                tags_json: JSON.stringify(['particles', 'aura', 'violet', 'trail']),
                features_json: JSON.stringify(['Persistent Footstep Trails', 'Adjustable Density in Settings', 'Full Multiplayer Broadcast']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_part_cherry_petals',
                name: 'Perfect Blossom Petal Drift',
                slug: 'perfect-blossom-petal-drift',
                description: 'Gentle falling pink cherry blossom petals swirling around your character, matching the Title Screen 2.0 vibe.',
                price_coins: 20000,
                price_cash: 7.99,
                category: 'particles',
                image_url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=500&q=80',
                badge: 'SEASONAL',
                stock: 999,
                item_type: 'particle',
                tags_json: JSON.stringify(['particles', 'sakura', 'cherry', 'blossom']),
                features_json: JSON.stringify(['Natural Breeze Physics', 'Floating Cherry Grove Petals', 'Cozy Aesthetic']),
                is_featured: 1,
                is_limited: 0
            },
            // Name Effects Category
            {
                id: 'prod_name_chroma_rgb',
                name: 'Chroma RGB Gradient Name Effect',
                slug: 'chroma-rgb-gradient-name',
                description: 'Dynamic animated RGB gradient scrolling smoothly across your in-game nametag, chat tag, and launcher profile.',
                price_coins: 10000,
                price_cash: 3.99,
                category: 'names',
                image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500&q=80',
                badge: 'ANIMATED NAME',
                stock: 999,
                item_type: 'name_effect',
                tags_json: JSON.stringify(['name', 'chroma', 'rgb', 'nametag']),
                features_json: JSON.stringify(['Smooth 60FPS Color Cycle', 'Visible to all Players', 'Tablist & Overhead Sync']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_name_gilded_gold',
                name: 'Gilded Gold Sovereign Nametag',
                slug: 'gilded-gold-sovereign-nametag',
                description: 'Shimmering metallic gold nametag crowned with a mini royal sovereign crest.',
                price_coins: 14000,
                price_cash: 5.50,
                category: 'names',
                image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
                badge: 'ROYAL',
                stock: 999,
                item_type: 'name_effect',
                tags_json: JSON.stringify(['name', 'gold', 'royal', 'nametag']),
                features_json: JSON.stringify(['Metallic Gold Sheen', 'Crown Overhead Crest', 'Permanent Unlock']),
                is_featured: 0,
                is_limited: 0
            },
            // Bundles Category
            {
                id: 'prod_bundle_founder_supreme',
                name: 'VORTEX Founder Supreme Bundle',
                slug: 'vortex-founder-supreme-bundle',
                description: 'The ultimate collector package: Founder Cape + Nebula Dragon Wings + Dark Matter Aura + Chroma Name + 10,000 Bonus Coins!',
                price_coins: 75000,
                price_cash: 29.99,
                category: 'bundles',
                image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&q=80',
                badge: '40% OFF BUNDLE',
                stock: 250,
                item_type: 'bundle',
                tags_json: JSON.stringify(['bundle', 'founder', 'wings', 'cape', 'featured']),
                features_json: JSON.stringify(['Founder Cape Included', 'Nebula Wings Included', 'Chroma Name Effect Included', '+10,000 VORTEX Coins Delivered']),
                is_featured: 1,
                is_limited: 1
            },
            // Premium Category
            {
                id: 'prod_rank_vip_permanent',
                name: 'VORTEX VIP Lifetime Membership',
                slug: 'vortex-vip-lifetime-membership',
                description: 'Lifetime VIP status with custom animated launcher themes, fast multi-threaded CDN downloads, and exclusive Discord perks.',
                price_coins: 50000,
                price_cash: 19.99,
                category: 'premium',
                image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80',
                badge: 'VIP PERMANENT',
                stock: 9999,
                item_type: 'rank',
                tags_json: JSON.stringify(['premium', 'vip', 'rank', 'lifetime', 'featured']),
                features_json: JSON.stringify(['Glowing Purple VIP Badge', 'Priority Mirror Downloads', 'Exclusive Beta Features', 'Discord VIP Role']),
                is_featured: 1,
                is_limited: 0
            },
            {
                id: 'prod_rank_mvp_permanent',
                name: 'VORTEX MVP+ Tier Lifetime',
                slug: 'vortex-mvp-tier-permanent',
                description: 'All VIP perks + unlimited custom cape uploads, dedicated 24/7 direct support, and early access to all future mod releases.',
                price_coins: 100000,
                price_cash: 39.99,
                category: 'premium',
                image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80',
                preview_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80',
                badge: 'MVP+ ELITE',
                stock: 9999,
                item_type: 'rank',
                tags_json: JSON.stringify(['premium', 'mvp', 'rank', 'elite', 'featured']),
                features_json: JSON.stringify(['Unlimited Custom Cape Uploads', 'All VIP Perks Included', 'Custom In-Game Cape Prefix', 'Direct Developer Access']),
                is_featured: 1,
                is_limited: 0
            }
        ];
        for (const p of allProducts) {
            const exists = this.queryOne('SELECT id FROM products WHERE id = ? OR slug = ?', [p.id, p.slug]);
            const tags = p.tags_json || JSON.stringify([p.category, p.item_type || 'item']);
            const preview = p.preview_url || p.image_url;
            const asset = p.asset_url || preview;
            const isLimited = p.is_limited ? 1 : 0;
            if (exists) {
                this.run(`UPDATE products 
           SET id = ?, name = ?, slug = ?, description = ?, price_coins = ?, price_cash = ?, category = ?, 
               image_url = ?, preview_url = ?, asset_url = ?, badge = ?, stock = ?, item_type = ?, features_json = ?, tags_json = ?, is_featured = ?, is_active = 1, is_limited = ?, updated_at = ?
           WHERE id = ?`, [p.id, p.name, p.slug, p.description, p.price_coins, p.price_cash || 0, p.category, p.image_url, preview, asset, p.badge || null, p.stock !== undefined ? p.stock : 999, p.item_type || 'addon', p.features_json || '[]', tags, p.is_featured ? 1 : 0, isLimited, now, exists.id]);
            }
            else {
                this.run(`INSERT INTO products (id, name, slug, description, price_coins, price_cash, category, image_url, preview_url, asset_url, badge, stock, item_type, features_json, tags_json, is_featured, is_active, is_limited, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`, [p.id, p.name, p.slug, p.description, p.price_coins, p.price_cash || 0, p.category, p.image_url, preview, asset, p.badge || null, p.stock !== undefined ? p.stock : 999, p.item_type || 'addon', p.features_json || '[]', tags, p.is_featured ? 1 : 0, isLimited, now, now]);
            }
        }
    }
    syncAccountMarketListings() {
        if (!this.db)
            return;
        const now = new Date().toISOString();
        const listings = [
            {
                id: 'acc_mkt_01',
                title: 'Full Access Java Edition (Clean Hypixel / Name Changeable)',
                edition: 'Java Edition',
                account_type: 'Full Access',
                java_username: 'VortexChampion',
                account_status: 'Verified Clean',
                features_included: JSON.stringify(['Microsoft Migrated', 'Unbanned on All Servers', 'Email Changeable', 'Name Changeable', 'Instant Delivery']),
                price_coins: 150000,
                price_cash: 18.99,
                stock: 12,
                seller_name: 'VORTEX OFFICIAL',
                seller_verified: 1,
                avatar_url: 'https://mc-heads.net/avatar/VortexChampion/128',
                delivery_payload: JSON.stringify({
                    edition: 'Java Edition',
                    username: 'VortexChampion',
                    login_type: 'Microsoft Account / Device Link',
                    recovery_email: 'delivered_acc_01@vortexclient.net',
                    instructions: 'Login credentials and account transfer authorization code generated successfully. Link this account to your launcher in Accounts tab.'
                })
            },
            {
                id: 'acc_mkt_02',
                title: 'Java Account with Donor OptiFine Cape & Lunar Wings',
                edition: 'Java Edition',
                account_type: 'Cape Included',
                java_username: 'CyberKnight_',
                account_status: 'Verified Clean',
                features_included: JSON.stringify(['Official OptiFine Cape', 'Lunar Cosmetic Wings', 'Clean Ban History', 'Full Mail Access']),
                price_coins: 135000,
                price_cash: 16.99,
                stock: 8,
                seller_name: 'ApexAccounts',
                seller_verified: 1,
                avatar_url: 'https://mc-heads.net/avatar/CyberKnight_/128',
                delivery_payload: JSON.stringify({
                    edition: 'Java Edition',
                    username: 'CyberKnight_',
                    optifine_cape: 'Active Donor Cape',
                    instructions: 'Full access credentials verified. Use OptiFine account portal to edit cape colors.'
                })
            },
            {
                id: 'acc_mkt_03',
                title: 'Hypixel MVP+ Rank Java Account (Level 92 Bedwars)',
                edition: 'Java Edition',
                account_type: 'Hypixel Ranked',
                java_username: 'StarStriker',
                account_status: 'Verified Clean',
                features_included: JSON.stringify(['Permanent MVP+ Rank', 'Level 92+ Stats', '3,500+ Bedwars Wins', 'Full Security Access']),
                price_coins: 220000,
                price_cash: 26.99,
                stock: 5,
                seller_name: 'ProGamerVault',
                seller_verified: 1,
                avatar_url: 'https://mc-heads.net/avatar/StarStriker/128',
                delivery_payload: JSON.stringify({
                    edition: 'Java Edition',
                    username: 'StarStriker',
                    rank: 'Hypixel MVP+',
                    instructions: 'Access granted. Open Accounts in VORTEX Launcher to authenticate and use your new profile.'
                })
            },
            {
                id: 'acc_mkt_04',
                title: 'Rare OG 3-Letter Username Account "V6X"',
                edition: 'Java Edition',
                account_type: 'OG Name',
                java_username: 'V6X',
                account_status: 'Ultra Rare',
                features_included: JSON.stringify(['Rare 3-Character Handle', 'Zero Ban History', 'Full Ownership Transfer', 'Lifetime Prestige']),
                price_coins: 350000,
                price_cash: 45.00,
                stock: 2,
                seller_name: 'VORTEX ELITE',
                seller_verified: 1,
                avatar_url: 'https://mc-heads.net/avatar/V6X/128',
                delivery_payload: JSON.stringify({
                    edition: 'Java Edition',
                    username: 'V6X',
                    type: 'Rare 3-Letter Username',
                    instructions: 'Ultra rare OG name account transferred. Ownership certificate logged.'
                })
            }
        ];
        for (const item of listings) {
            const exists = this.queryOne('SELECT id FROM account_market_listings WHERE id = ?', [item.id]);
            if (exists) {
                this.run(`UPDATE account_market_listings
           SET title = ?, edition = ?, account_type = ?, java_username = ?, account_status = ?,
               features_included = ?, price_coins = ?, price_cash = ?, stock = ?, seller_name = ?,
               seller_verified = ?, avatar_url = ?, delivery_payload = ?
           WHERE id = ?`, [item.title, item.edition, item.account_type, item.java_username, item.account_status,
                    item.features_included, item.price_coins, item.price_cash, item.stock, item.seller_name,
                    item.seller_verified, item.avatar_url, item.delivery_payload, item.id]);
            }
            else {
                this.run(`INSERT INTO account_market_listings
            (id, title, edition, account_type, java_username, account_status, features_included, price_coins, price_cash, stock, seller_name, seller_verified, avatar_url, delivery_payload, is_sold, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`, [item.id, item.title, item.edition, item.account_type, item.java_username, item.account_status,
                    item.features_included, item.price_coins, item.price_cash, item.stock, item.seller_name,
                    item.seller_verified, item.avatar_url, item.delivery_payload, now]);
            }
        }
    }
    seedDefaultData() {
        if (!this.db)
            return;
        // Check if seeded
        const usersCount = this.queryOne('SELECT COUNT(*) as count FROM users');
        if (usersCount && usersCount.count > 0) {
            return; // already seeded
        }
        const now = new Date().toISOString();
        const passwordHash = bcryptjs_1.default.hashSync('Admin123!', 10);
        const adminId = 'usr_admin_001';
        // Seed Admin User
        this.run(`INSERT INTO users (id, username, email, password_hash, role, coin_balance, mfa_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [adminId, 'VortexAdmin', 'admin@vortexclient.net', passwordHash, 'owner', 250000, 0, now, now]);
        this.run(`INSERT INTO coin_balances (user_id, balance, updated_at) VALUES (?, ?, ?)`, [adminId, 250000, now]);
        this.run(`INSERT INTO coin_transactions (id, user_id, amount, balance_after, type, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, ['tx_init_001', adminId, 250000, 250000, 'credit', 'Genesis Founder Balance Allocation', now]);
        this.run(`INSERT INTO admin_users (id, user_id, role, granted_by, created_at)
       VALUES (?, ?, ?, ?, ?)`, ['adm_001', adminId, 'owner', 'SYSTEM', now]);
        // Seed Sample Minecraft Account (Offline / Dev mode ready)
        this.run(`INSERT INTO minecraft_accounts (id, user_id, uuid, username, avatar_url, skin_url, account_type, access_token, expires_at, selected)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            'mc_acc_001',
            adminId,
            '853c80ef-3c37-49fd-aa49-938b674adae6',
            'VortexPlayer',
            'https://mc-heads.net/avatar/VortexPlayer/128',
            'https://textures.minecraft.net/texture/292009a4925b33f60c3e49ff4fde5fb5503429f9c6394a615d1833f467f7e4e6',
            'offline',
            'vortex_dev_token_sample',
            Date.now() + 86400000 * 365,
            1
        ]);
        // Seed Default Profiles
        const defaultProfiles = [
            {
                id: 'prof_vanilla_latest',
                name: 'Vanilla 1.21.4',
                minecraft_version: '1.21.4',
                mod_loader: 'vanilla',
                min_ram: 2,
                max_ram: 4,
                is_preset: 1,
                preset_type: 'Vanilla',
                icon: 'cube',
            },
            {
                id: 'prof_fabric_perf',
                name: 'Fabric Performance 1.21.4',
                minecraft_version: '1.21.4',
                mod_loader: 'fabric',
                loader_version: '0.16.9',
                min_ram: 3,
                max_ram: 6,
                is_preset: 1,
                preset_type: 'Performance',
                icon: 'zap',
            },
            {
                id: 'prof_forge_pvp',
                name: 'Forge PvP 1.20.1',
                minecraft_version: '1.20.1',
                mod_loader: 'forge',
                loader_version: '47.3.0',
                min_ram: 4,
                max_ram: 8,
                is_preset: 1,
                preset_type: 'PvP',
                icon: 'swords',
            },
            {
                id: 'prof_neoforge_survival',
                name: 'NeoForge Survival 1.21.1',
                minecraft_version: '1.21.1',
                mod_loader: 'neoforge',
                loader_version: '21.1.86',
                min_ram: 4,
                max_ram: 8,
                is_preset: 1,
                preset_type: 'Survival',
                icon: 'shield',
            },
            {
                id: 'prof_quilt_modded',
                name: 'Quilt Ultra 1.21.1',
                minecraft_version: '1.21.1',
                mod_loader: 'quilt',
                loader_version: '0.26.1',
                min_ram: 4,
                max_ram: 8,
                is_preset: 1,
                preset_type: 'Custom',
                icon: 'layers',
            }
        ];
        for (const p of defaultProfiles) {
            this.run(`INSERT INTO profiles (id, name, minecraft_version, mod_loader, loader_version, icon, min_ram, max_ram, is_preset, preset_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [p.id, p.name, p.minecraft_version, p.mod_loader, p.loader_version || null, p.icon, p.min_ram, p.max_ram, p.is_preset, p.preset_type, Date.now()]);
        }
        // Seed Store Capes
        const capes = [
            {
                id: 'cape_void_nebula',
                name: 'Void Nebula Animated Cape',
                description: 'Swirling celestial cosmic purple vortex animation with particle glow.',
                price_coins: 35000,
                category: 'animated',
                texture_url: 'https://textures.minecraft.net/texture/234ef111b79f0c5d80986af7ab870741db852838da42a14f441e62d574e8',
                preview_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&q=80',
                author: 'Vortex Studios',
                is_exclusive: 1
            },
            {
                id: 'cape_cyber_glitch',
                name: 'Cyber Glitch Neon Cape',
                description: 'Electrified neon purple glitch streaks matching Vortex aesthetics.',
                price_coins: 25000,
                category: 'hd',
                texture_url: 'https://textures.minecraft.net/texture/34407b1a20ef0d276b9dfa3e9c5ec8cbdb1070ff0306bf1a3bf91bf12d4d',
                preview_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400&q=80',
                author: 'KryptonFX',
                is_exclusive: 0
            },
            {
                id: 'cape_dragon_flame',
                name: 'Ender Dragon Core Cape',
                description: 'Deep violet ender flames forged in the End dimension.',
                price_coins: 50000,
                category: 'exclusive',
                texture_url: 'https://textures.minecraft.net/texture/76a6cf389b25fbef79919b4566ff30ff18a7c28eb56d1161d2d0b8f170f3f3e',
                preview_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&q=80',
                author: 'Vortex Elite',
                is_exclusive: 1
            },
            {
                id: 'cape_celestial_aurora',
                name: 'Celestial Aurora Borealis',
                description: 'Shifting radiant northern lights across a star-studded fabric.',
                price_coins: 30000,
                category: 'community',
                texture_url: 'https://textures.minecraft.net/texture/8a6e84d4b248a38b1f5e2bf80bdf4b42b78119eb8bb08491c7c91a3c7cb',
                preview_url: 'https://images.unsplash.com/photo-1531306728370-e2ebd9d7bb99?w=400&q=80',
                author: 'LunarFox',
                is_exclusive: 0
            }
        ];
        for (const c of capes) {
            this.run(`INSERT INTO capes (id, name, description, price_coins, category, texture_url, preview_url, author, is_exclusive, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [c.id, c.name, c.description, c.price_coins, c.category, c.texture_url, c.preview_url, c.author, c.is_exclusive, now]);
        }
        // Grant Admin default Founder Cape
        this.run(`INSERT OR IGNORE INTO user_capes (id, user_id, cape_id, acquired_at, source, active, is_equipped)
       VALUES (?, ?, ?, ?, 'founder_grant', 1, 1)`, ['uc_admin_founder_001', adminId, 'cape_vortex_founder', now]);
        this.run(`INSERT OR REPLACE INTO equipped_capes (user_id, cape_id, updated_at)
       VALUES (?, ?, ?)`, [adminId, 'cape_vortex_founder', now]);
        // Seed Products
        const products = [
            {
                id: 'prod_vortex_vip',
                name: 'Vortex Client VIP Lifetime',
                slug: 'vortex-vip-lifetime',
                description: 'Unlocks custom launcher animated backgrounds, priority cloud downloads, and exclusive Discord rank.',
                price_coins: 100000,
                category: 'ranks',
                image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80',
                badge: 'VIP PERK',
                is_featured: 1
            },
            {
                id: 'prod_custom_wings',
                name: 'Holographic Dragon Wings',
                slug: 'holographic-dragon-wings',
                description: 'Fluid 3D holographic wings visible in third-person view for all Vortex Client users.',
                price_coins: 75000,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&q=80',
                badge: 'HOT',
                is_featured: 1
            },
            {
                id: 'prod_neon_bandana',
                name: 'Neon Cyber Bandana',
                slug: 'neon-cyber-bandana',
                description: 'Glowing purple cybernetic head accessory with dynamic pulsation.',
                price_coins: 20000,
                category: 'cosmetics',
                image_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=400&q=80',
                badge: 'NEW',
                is_featured: 0
            },
            {
                id: 'prod_speed_engine',
                name: 'VORTEX Turbo Downloader Pack',
                slug: 'turbo-downloader',
                description: 'Unlocks 10 concurrent download threads with ultra high-speed mirrors for instant modpack installations.',
                price_coins: 40000,
                category: 'launcher',
                image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&q=80',
                badge: 'SPEED',
                is_featured: 0
            }
        ];
        for (const p of products) {
            this.run(`INSERT OR IGNORE INTO products (id, name, slug, description, price_coins, category, image_url, badge, is_featured, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [p.id, p.name, p.slug, p.description, p.price_coins, p.category, p.image_url, p.badge, p.is_featured, now]);
        }
        // Seed Servers
        const servers = [
            {
                id: 'srv_hypixel',
                name: 'Hypixel Network',
                address: 'mc.hypixel.net',
                port: 25565,
                icon_url: 'https://api.mcsrvstat.us/icon/mc.hypixel.net',
                is_favorite: 1,
                motd: '§aHypixel Network §c[1.8-1.21] §e§lBEDWARS & SKYBLOCK',
                last_ping_ms: 24,
                last_players_online: 48920,
                last_players_max: 100000
            },
            {
                id: 'srv_vortex_official',
                name: 'Vortex Official SMP',
                address: 'play.vortexclient.net',
                port: 25565,
                icon_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=64&q=80',
                is_favorite: 1,
                motd: '§5§lVORTEX CLIENT §dOfficial Season 4 §7• §bHigh FPS Optimized',
                last_ping_ms: 18,
                last_players_online: 1420,
                last_players_max: 3000
            },
            {
                id: 'srv_pvp_land',
                name: 'PvP Land Practice',
                address: 'pvp.land',
                port: 25565,
                icon_url: 'https://api.mcsrvstat.us/icon/pvp.land',
                is_favorite: 0,
                motd: '§bPvP Land §7- §fThe #1 Practice Server with No Lag Knockback',
                last_ping_ms: 32,
                last_players_online: 850,
                last_players_max: 2000
            }
        ];
        for (const s of servers) {
            this.run(`INSERT OR IGNORE INTO servers (id, name, address, port, icon_url, is_favorite, motd, last_ping_ms, last_players_online, last_players_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [s.id, s.name, s.address, s.port, s.icon_url, s.is_favorite, s.motd, s.last_ping_ms, s.last_players_online, s.last_players_max]);
        }
        // Seed News
        const newsArticles = [
            {
                id: 'news_001',
                title: 'VORTEX CLIENT v1.0 Released Worldwide!',
                category: 'Vortex',
                summary: 'Experience next-generation Minecraft Java performance with instant downloads, built-in Modrinth integration, and zero lag.',
                content: 'Welcome to VORTEX CLIENT! Our mission is to deliver the fastest, most reliable, and aesthetically stunning Minecraft Java launcher ever built. With real download parallelization, SHA1 auto-repair, and complete support for Fabric, Forge, NeoForge, and Quilt, you are in complete control of your gameplay experience.',
                image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80',
                date: '2026-11-28',
                author: 'Vortex Core Team'
            },
            {
                id: 'news_002',
                title: 'Minecraft Java Edition 1.21.4 Released',
                category: 'Minecraft',
                summary: 'Mojang Studios has officially shipped Minecraft 1.21.4 with resin blocks, pale garden improvements, and creaking heart tweaks.',
                content: 'Minecraft 1.21.4 is now fully supported on VORTEX CLIENT. You can install vanilla or compatible Fabric/NeoForge loaders directly with a single click. Download sizes and checksums are verified on the fly.',
                image_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&q=80',
                date: '2026-11-26',
                author: 'Mojang News'
            },
            {
                id: 'news_003',
                title: 'Top 10 Performance Mods for 500+ FPS',
                category: 'Update',
                summary: 'How Sodium, Lithium, FerriteCore, and ImmediatelyFast combine to give you the smoothest PvP and survival gameplay.',
                content: 'Our latest guide explores how modern Fabric optimizations bypass Vanilla rendering bottlenecks. Check out the Mods tab in VORTEX CLIENT to install them directly to any of your profiles!',
                image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&q=80',
                date: '2026-11-24',
                author: 'ApexPro'
            }
        ];
        for (const n of newsArticles) {
            this.run(`INSERT OR IGNORE INTO news (id, title, category, summary, content, image_url, date, author)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [n.id, n.title, n.category, n.summary, n.content, n.image_url, n.date, n.author]);
        }
        // Seed Coin Packages (Section 5)
        const defaultPackages = [
            { id: 'coin_10k', name: '10,000 COIN', coin_amount: 10000, price: 1.50, badge: 'STARTER', popular: 0 },
            { id: 'coin_25k', name: '25,000 COIN', coin_amount: 25000, price: 3.50, badge: null, popular: 0 },
            { id: 'coin_50k', name: '50,000 COIN', coin_amount: 50000, price: 6.50, badge: 'MOST POPULAR', popular: 1 },
            { id: 'coin_100k', name: '100,000 COIN', coin_amount: 100000, price: 12.00, badge: '+15% BONUS', popular: 0 },
            { id: 'coin_250k', name: '250,000 COIN', coin_amount: 250000, price: 28.00, badge: 'BEST VALUE', popular: 1 },
            { id: 'coin_500k', name: '500,000 COIN', coin_amount: 500000, price: 50.00, badge: '+40% BONUS', popular: 0 },
            { id: 'coin_1m', name: '1,000,000 COIN', coin_amount: 1000000, price: 95.00, badge: 'MEGA DEAL', popular: 0 },
        ];
        for (const pkg of defaultPackages) {
            this.run(`INSERT OR REPLACE INTO coin_packages (id, name, coin_amount, price, currency, badge, popular, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'USD', ?, ?, 1, ?, ?)`, [pkg.id, pkg.name, pkg.coin_amount, pkg.price, pkg.badge, pkg.popular, now, now]);
        }
        // Seed Global Settings
        const defaultSettings = {
            language: 'en_US',
            startWithWindows: 'false',
            minimizeToTray: 'true',
            enableNotifications: 'true',
            autoUpdate: 'true',
            gameDirectory: '', // will be set dynamically to %APPDATA%/.minecraft or custom
            javaPath: '',
            allocatedRam: '4',
            jvmArguments: '-XX:+UseG1GC -Dsun.rmi.dgc.server.gcInterval=2147483646 -XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M',
            resolutionWidth: '1280',
            resolutionHeight: '720',
            downloadLocation: '',
            maxDownloadSpeedMbps: '0', // unlimited
            concurrentDownloads: '6',
            theme: 'neon-purple',
            uiScale: '100',
            animationsEnabled: 'true',
            backgroundParticles: 'true',
            paymentSuccessUrl: 'https://vortexclient.net/thank-you',
            paymentFailureUrl: 'https://vortexclient.net/payment-failed'
        };
        for (const [k, v] of Object.entries(defaultSettings)) {
            this.run(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, [k, v]);
        }
    }
}
exports.DatabaseService = DatabaseService;
