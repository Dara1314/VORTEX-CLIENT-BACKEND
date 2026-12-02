"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginHistory = exports.minecraftSessions = exports.minecraftProfiles = exports.minecraftAccounts = exports.passwordResets = exports.emailVerifications = exports.userSessions = exports.auditLogs = exports.adminUsers = exports.userCapes = exports.capes = exports.productPurchases = exports.userProducts = exports.productInventory = exports.products = exports.productCategories = exports.paymentWebhookEvents = exports.paymentTransactions = exports.paymentOrders = exports.coinTransactions = exports.coinPackages = exports.coinWallets = exports.users = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
/**
 * 1. Users Table (Core VORTEX Account)
 */
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    username: (0, pg_core_1.varchar)('username', { length: 50 }).notNull().unique(),
    email: (0, pg_core_1.varchar)('email', { length: 255 }).notNull().unique(),
    passwordHash: (0, pg_core_1.text)('password_hash').notNull(),
    role: (0, pg_core_1.varchar)('role', { length: 20 }).notNull().default('user'),
    coinBalance: (0, pg_core_1.integer)('coin_balance').notNull().default(1000),
    emailVerified: (0, pg_core_1.boolean)('email_verified').notNull().default(false),
    termsAccepted: (0, pg_core_1.boolean)('terms_accepted').notNull().default(true),
    mfaSecret: (0, pg_core_1.text)('mfa_secret'),
    mfaEnabled: (0, pg_core_1.boolean)('mfa_enabled').notNull().default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 2. Coin Wallets Table (One Wallet per VORTEX User)
 */
exports.coinWallets = (0, pg_core_1.pgTable)('coin_wallets', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().unique().references(() => exports.users.id, { onDelete: 'cascade' }),
    balance: (0, pg_core_1.bigint)('balance', { mode: 'number' }).notNull().default(0),
    totalPurchased: (0, pg_core_1.bigint)('total_purchased', { mode: 'number' }).notNull().default(0),
    totalSpent: (0, pg_core_1.bigint)('total_spent', { mode: 'number' }).notNull().default(0),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 3. Coin Packages Table (Configurable by Admin)
 */
exports.coinPackages = (0, pg_core_1.pgTable)('coin_packages', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    coinAmount: (0, pg_core_1.integer)('coin_amount').notNull(),
    bonusCoins: (0, pg_core_1.integer)('bonus_coins').notNull().default(0),
    totalCoins: (0, pg_core_1.integer)('total_coins').notNull(),
    priceUsd: (0, pg_core_1.real)('price_usd').notNull(),
    currency: (0, pg_core_1.varchar)('currency', { length: 8 }).notNull().default('USD'),
    badge: (0, pg_core_1.varchar)('badge', { length: 50 }),
    popular: (0, pg_core_1.boolean)('popular').notNull().default(false),
    active: (0, pg_core_1.boolean)('active').notNull().default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 4. Coin Transactions Table (Immutable Financial Ledger)
 */
exports.coinTransactions = (0, pg_core_1.pgTable)('coin_transactions', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    orderId: (0, pg_core_1.varchar)('order_id', { length: 64 }),
    paymentId: (0, pg_core_1.varchar)('payment_id', { length: 64 }),
    amount: (0, pg_core_1.integer)('amount').notNull(), // positive for credits, negative for deductions
    balanceBefore: (0, pg_core_1.integer)('balance_before'),
    balanceAfter: (0, pg_core_1.integer)('balance_after').notNull(),
    type: (0, pg_core_1.varchar)('type', { length: 32 }).notNull(), // 'Top Up', 'Product Purchase', 'Cape Purchase', 'Refund', 'Admin Credit', 'Admin Deduction', 'Promotional Bonus'
    description: (0, pg_core_1.text)('description').notNull(),
    referenceId: (0, pg_core_1.varchar)('reference_id', { length: 128 }),
    status: (0, pg_core_1.varchar)('status', { length: 32 }).notNull().default('COMPLETED'),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 5. Payment Orders Table (CutLuy KHQR Orders)
 */
exports.paymentOrders = (0, pg_core_1.pgTable)('payment_orders', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    orderId: (0, pg_core_1.varchar)('order_id', { length: 64 }).notNull().unique(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    packageId: (0, pg_core_1.varchar)('package_id', { length: 64 }).notNull().references(() => exports.coinPackages.id),
    coinAmount: (0, pg_core_1.integer)('coin_amount').notNull(),
    bonusCoins: (0, pg_core_1.integer)('bonus_coins').notNull().default(0),
    totalCoins: (0, pg_core_1.integer)('total_coins').notNull(),
    amountUsd: (0, pg_core_1.real)('amount_usd').notNull(),
    currency: (0, pg_core_1.varchar)('currency', { length: 8 }).notNull().default('USD'),
    provider: (0, pg_core_1.varchar)('provider', { length: 32 }).notNull().default('cutluy'),
    providerPaymentId: (0, pg_core_1.varchar)('provider_payment_id', { length: 128 }),
    referenceId: (0, pg_core_1.varchar)('reference_id', { length: 128 }).notNull(),
    qrString: (0, pg_core_1.text)('qr_string'),
    checkoutUrl: (0, pg_core_1.text)('checkout_url'),
    status: (0, pg_core_1.varchar)('status', { length: 32 }).notNull().default('pending'), // 'pending', 'scanned', 'paid', 'expired', 'failed', 'cancelled'
    expiresAt: (0, pg_core_1.timestamp)('expires_at', { withTimezone: true }),
    paidAt: (0, pg_core_1.timestamp)('paid_at', { withTimezone: true }),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 6. Payment Transactions Table
 */
exports.paymentTransactions = (0, pg_core_1.pgTable)('payment_transactions', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    paymentOrderId: (0, pg_core_1.varchar)('payment_order_id', { length: 64 }).notNull().references(() => exports.paymentOrders.id, { onDelete: 'cascade' }),
    providerTransactionId: (0, pg_core_1.varchar)('provider_transaction_id', { length: 128 }),
    provider: (0, pg_core_1.varchar)('provider', { length: 32 }).notNull().default('cutluy'),
    amount: (0, pg_core_1.real)('amount').notNull(),
    currency: (0, pg_core_1.varchar)('currency', { length: 8 }).notNull().default('USD'),
    status: (0, pg_core_1.varchar)('status', { length: 32 }).notNull(),
    approvedAt: (0, pg_core_1.timestamp)('approved_at', { withTimezone: true }),
    rawReference: (0, pg_core_1.text)('raw_reference'),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 7. Payment Webhook Events Table (Idempotency & Replay Protection)
 */
exports.paymentWebhookEvents = (0, pg_core_1.pgTable)('payment_webhook_events', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    eventType: (0, pg_core_1.varchar)('event_type', { length: 64 }).notNull(),
    provider: (0, pg_core_1.varchar)('provider', { length: 32 }).notNull().default('cutluy'),
    payload: (0, pg_core_1.text)('payload').notNull(),
    signature: (0, pg_core_1.text)('signature'),
    idempotencyKey: (0, pg_core_1.varchar)('idempotency_key', { length: 128 }).unique(),
    processedAt: (0, pg_core_1.timestamp)('processed_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 8. Product Categories Table
 */
exports.productCategories = (0, pg_core_1.pgTable)('product_categories', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    slug: (0, pg_core_1.varchar)('slug', { length: 64 }).notNull().unique(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    icon: (0, pg_core_1.varchar)('icon', { length: 64 }),
    displayOrder: (0, pg_core_1.integer)('display_order').notNull().default(0),
    active: (0, pg_core_1.boolean)('active').notNull().default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 9. Products Table (Digital Marketplace Items)
 */
exports.products = (0, pg_core_1.pgTable)('products', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    categoryId: (0, pg_core_1.varchar)('category_id', { length: 64 }),
    category: (0, pg_core_1.varchar)('category', { length: 64 }).notNull(), // 'capes', 'skins', 'cosmetics', 'pets', 'particles', 'names', 'memberships', 'bundles'
    name: (0, pg_core_1.varchar)('name', { length: 128 }).notNull(),
    slug: (0, pg_core_1.varchar)('slug', { length: 128 }).notNull().unique(),
    description: (0, pg_core_1.text)('description'),
    priceCoins: (0, pg_core_1.integer)('price_coins').notNull(),
    imageUrl: (0, pg_core_1.text)('image_url').notNull(),
    previewUrl: (0, pg_core_1.text)('preview_url'),
    badge: (0, pg_core_1.varchar)('badge', { length: 32 }),
    isFeatured: (0, pg_core_1.boolean)('is_featured').notNull().default(false),
    isAvailable: (0, pg_core_1.boolean)('is_available').notNull().default(true),
    stockUnlimited: (0, pg_core_1.boolean)('stock_unlimited').notNull().default(true),
    stockQuantity: (0, pg_core_1.integer)('stock_quantity').notNull().default(9999),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 10. Product Inventory Table
 */
exports.productInventory = (0, pg_core_1.pgTable)('product_inventory', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    productId: (0, pg_core_1.varchar)('product_id', { length: 64 }).notNull().unique().references(() => exports.products.id, { onDelete: 'cascade' }),
    sku: (0, pg_core_1.varchar)('sku', { length: 64 }),
    stock: (0, pg_core_1.integer)('stock').notNull().default(9999),
    reservedStock: (0, pg_core_1.integer)('reserved_stock').notNull().default(0),
    lastRestockedAt: (0, pg_core_1.timestamp)('last_restocked_at', { withTimezone: true }),
});
/**
 * 11. User Products Table (Owned Digital Goods)
 */
exports.userProducts = (0, pg_core_1.pgTable)('user_products', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    productId: (0, pg_core_1.varchar)('product_id', { length: 64 }).notNull().references(() => exports.products.id, { onDelete: 'cascade' }),
    acquiredAt: (0, pg_core_1.timestamp)('acquired_at', { withTimezone: true }).defaultNow().notNull(),
    source: (0, pg_core_1.varchar)('source', { length: 32 }).notNull().default('store_purchase'),
    active: (0, pg_core_1.boolean)('active').notNull().default(true),
});
/**
 * 12. Product Purchases Table
 */
exports.productPurchases = (0, pg_core_1.pgTable)('product_purchases', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    productId: (0, pg_core_1.varchar)('product_id', { length: 64 }).notNull().references(() => exports.products.id, { onDelete: 'cascade' }),
    transactionId: (0, pg_core_1.varchar)('transaction_id', { length: 64 }).notNull(),
    priceCoins: (0, pg_core_1.integer)('price_coins').notNull(),
    status: (0, pg_core_1.varchar)('status', { length: 32 }).notNull().default('COMPLETED'),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 13. Capes Table (VORTEX Cape Marketplace)
 */
exports.capes = (0, pg_core_1.pgTable)('capes', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 128 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    priceCoins: (0, pg_core_1.integer)('price_coins').notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 64 }).notNull(), // 'Vortex', 'Gaming', 'Premium', 'Limited', 'Event', 'Seasonal', 'Animated'
    textureUrl: (0, pg_core_1.text)('texture_url').notNull(),
    previewUrl: (0, pg_core_1.text)('preview_url'),
    author: (0, pg_core_1.varchar)('author', { length: 64 }),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 32 }).default('Rare'),
    isFeatured: (0, pg_core_1.boolean)('is_featured').notNull().default(false),
    isExclusive: (0, pg_core_1.boolean)('is_exclusive').notNull().default(false),
    active: (0, pg_core_1.boolean)('active').notNull().default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 14. User Capes Table (Cape Inventory & Equipped State)
 */
exports.userCapes = (0, pg_core_1.pgTable)('user_capes', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    capeId: (0, pg_core_1.varchar)('cape_id', { length: 64 }).notNull().references(() => exports.capes.id, { onDelete: 'cascade' }),
    acquiredAt: (0, pg_core_1.timestamp)('acquired_at', { withTimezone: true }).defaultNow().notNull(),
    source: (0, pg_core_1.varchar)('source', { length: 32 }).notNull().default('store_purchase'),
    active: (0, pg_core_1.boolean)('active').notNull().default(true),
    isEquipped: (0, pg_core_1.boolean)('is_equipped').notNull().default(false),
});
/**
 * 15. Admin Users Table
 */
exports.adminUsers = (0, pg_core_1.pgTable)('admin_users', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().unique().references(() => exports.users.id, { onDelete: 'cascade' }),
    role: (0, pg_core_1.varchar)('role', { length: 32 }).notNull().default('admin'),
    permissions: (0, pg_core_1.text)('permissions').default('all'),
    grantedBy: (0, pg_core_1.varchar)('granted_by', { length: 64 }),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * 16. Audit Logs Table (Full Audit Trail of Economy & Admin Actions)
 */
exports.auditLogs = (0, pg_core_1.pgTable)('audit_logs', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    actorId: (0, pg_core_1.varchar)('actor_id', { length: 64 }),
    actorName: (0, pg_core_1.varchar)('actor_name', { length: 128 }).notNull(),
    action: (0, pg_core_1.varchar)('action', { length: 64 }).notNull(),
    targetType: (0, pg_core_1.varchar)('target_type', { length: 64 }).notNull(),
    targetId: (0, pg_core_1.varchar)('target_id', { length: 64 }),
    details: (0, pg_core_1.text)('details'),
    reason: (0, pg_core_1.text)('reason'),
    ipAddress: (0, pg_core_1.varchar)('ip_address', { length: 45 }),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
/**
 * User Sessions & Minecraft Auth Tables
 */
exports.userSessions = (0, pg_core_1.pgTable)('user_sessions', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    token: (0, pg_core_1.text)('token').notNull().unique(),
    rememberMe: (0, pg_core_1.boolean)('remember_me').notNull().default(false),
    ipAddress: (0, pg_core_1.varchar)('ip_address', { length: 45 }),
    userAgent: (0, pg_core_1.text)('user_agent'),
    expiresAt: (0, pg_core_1.bigint)('expires_at', { mode: 'number' }).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
exports.emailVerifications = (0, pg_core_1.pgTable)('email_verifications', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    email: (0, pg_core_1.varchar)('email', { length: 255 }).notNull(),
    token: (0, pg_core_1.varchar)('token', { length: 128 }).notNull().unique(),
    code: (0, pg_core_1.varchar)('code', { length: 6 }).notNull(),
    expiresAt: (0, pg_core_1.bigint)('expires_at', { mode: 'number' }).notNull(),
    verifiedAt: (0, pg_core_1.timestamp)('verified_at', { withTimezone: true }),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
exports.passwordResets = (0, pg_core_1.pgTable)('password_resets', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    email: (0, pg_core_1.varchar)('email', { length: 255 }).notNull(),
    token: (0, pg_core_1.varchar)('token', { length: 128 }).notNull().unique(),
    code: (0, pg_core_1.varchar)('code', { length: 6 }).notNull(),
    expiresAt: (0, pg_core_1.bigint)('expires_at', { mode: 'number' }).notNull(),
    usedAt: (0, pg_core_1.timestamp)('used_at', { withTimezone: true }),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
exports.minecraftAccounts = (0, pg_core_1.pgTable)('minecraft_accounts', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).references(() => exports.users.id, { onDelete: 'set null' }),
    uuid: (0, pg_core_1.varchar)('uuid', { length: 64 }).notNull(),
    username: (0, pg_core_1.varchar)('username', { length: 32 }).notNull(),
    avatarUrl: (0, pg_core_1.text)('avatar_url').notNull(),
    skinUrl: (0, pg_core_1.text)('skin_url'),
    capeUrl: (0, pg_core_1.text)('cape_url'),
    accountType: (0, pg_core_1.varchar)('account_type', { length: 32 }).notNull().default('microsoft'),
    accessToken: (0, pg_core_1.text)('access_token').notNull(),
    refreshToken: (0, pg_core_1.text)('refresh_token'),
    expiresAt: (0, pg_core_1.bigint)('expires_at', { mode: 'number' }).notNull(),
    selected: (0, pg_core_1.boolean)('selected').notNull().default(false),
    isPremium: (0, pg_core_1.boolean)('is_premium').notNull().default(true),
    ownershipVerified: (0, pg_core_1.boolean)('ownership_verified').notNull().default(true),
    authStatus: (0, pg_core_1.varchar)('auth_status', { length: 32 }).notNull().default('PREMIUM'),
    lastVerifiedAt: (0, pg_core_1.timestamp)('last_verified_at', { withTimezone: true }),
});
exports.minecraftProfiles = (0, pg_core_1.pgTable)('minecraft_profiles', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    accountId: (0, pg_core_1.varchar)('account_id', { length: 64 }).notNull().references(() => exports.minecraftAccounts.id, { onDelete: 'cascade' }),
    profileData: (0, pg_core_1.text)('profile_data'),
    skinVariant: (0, pg_core_1.varchar)('skin_variant', { length: 16 }).default('classic'),
    lastSyncedAt: (0, pg_core_1.timestamp)('last_synced_at', { withTimezone: true }),
});
exports.minecraftSessions = (0, pg_core_1.pgTable)('minecraft_sessions', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    accountId: (0, pg_core_1.varchar)('account_id', { length: 64 }).notNull().references(() => exports.minecraftAccounts.id, { onDelete: 'cascade' }),
    sessionToken: (0, pg_core_1.text)('session_token').notNull(),
    serverHash: (0, pg_core_1.varchar)('server_hash', { length: 64 }),
    expiresAt: (0, pg_core_1.bigint)('expires_at', { mode: 'number' }).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at', { withTimezone: true }).defaultNow().notNull(),
});
exports.loginHistory = (0, pg_core_1.pgTable)('login_history', {
    id: (0, pg_core_1.varchar)('id', { length: 64 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 64 }).notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    ipAddress: (0, pg_core_1.varchar)('ip_address', { length: 45 }),
    device: (0, pg_core_1.text)('device'),
    status: (0, pg_core_1.varchar)('status', { length: 32 }).notNull(),
    timestamp: (0, pg_core_1.timestamp)('timestamp', { withTimezone: true }).defaultNow().notNull(),
});
