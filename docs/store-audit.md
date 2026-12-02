# VORTEX CLIENT — STORE SYSTEM ARCHITECTURE & AUDIT REPORT

## 1. Executive Summary
This document provides the foundational audit of the Store, Wallet, Inventory, and KHQR Payment systems inside the **VORTEX CLIENT Minecraft Java Launcher**.

---

## 2. Component Inventory

### A. Frontend (React 18 + Vite + Tailwind CSS)
- **Store Page** (`src/pages/StorePage.tsx`):
  - Currently contains hardcoded demo arrays for top-up packs and 4 featured items.
  - Lacks dynamic categories (Featured, Capes, Pets, Cosmetics, Particles, Name Effects, Bundles, Premium, Inventory).
  - Lacks search, sorting, server pagination, product detail views, and confirm/insufficient balance modals.
- **Cosmetics Page** (`src/pages/CosmeticsPage.tsx`):
  - Equipped 3D cape preview and cosmetic switcher.
- **State Management** (`src/store/useLauncherStore.ts`):
  - Has state for `vCoins`, `wallet`, `buyStoreItem`, but needs integration with real server-authoritative store queries and cache invalidation.
- **Safe API Bridge** (`src/services/api.ts`):
  - Exposes `vortexAPI.store`, needs full coverage for products, pagination, inventory, purchase idempotency, and admin controls.

### B. Electron Main Process & IPC
- **Entry & Server** (`electron/main.ts`, `dist-electron/server.js`):
  - Runs Express/Fastify REST server on port 4000 for CutLuy webhooks and local/remote API requests.
- **IPC Handlers** (`electron/ipcHandlers.ts`):
  - Contains basic `store:*` channels, needing expansion for products catalog, search, pagination, atomic purchases with idempotency keys, inventory ownership, item equip, and admin management.
- **Preload** (`electron/preload.ts`):
  - Exposes `vortexAPI.store` via `contextBridge` (`nodeIntegration: false`, `contextIsolation: true`).

### C. Backend Services (`dist-electron/services/`)
- `storeService.js`: Core service querying `products`, `orders`, `user_items`, `coin_wallets`, and `coin_transactions`.
- `cutluyPaymentService.js`: KHQR payment generation and HMAC-SHA256 webhook verification.
- `capeService.js`: Cape delivery and in-game client injection via `/api/minecraft/cape`.
- `authService.js`: Argon2id password hashing and JWT token validation.

### D. Database Layer (`dist-electron/database/`)
- Embedded SQLite (`sql.js`) with persistent file at `appData/VortexClient/data/vortex.db`.
- PostgreSQL / Drizzle ORM schema (`schema.js`).
- Key tables:
  - `products` (id, slug, name, description, category, price_coins, image_url, preview_url, stock, is_featured, is_active, created_at)
  - `user_products` / `user_items` (user_id, product_id, acquired_at, active, delivery_payload)
  - `coin_wallets` (user_id, balance, total_deposited, total_spent)
  - `coin_transactions` (id, user_id, order_id, amount, balance_before, balance_after, type, reference_id)
  - `orders` & `order_items` (financial order records and purchase details)
  - `payment_orders` & `webhook_events` (CutLuy KHQR tracking and replay protection)
  - `capes` & `user_capes` (Minecraft cape assets and equipped states)

---

## 3. Findings & Required Repairs

1. **Product Schema Enhancements**:
   - Ensure `is_active`, `is_limited`, `tags`, and unique index on `(user_id, product_id)` in `user_products` to enforce non-repeatable purchases.
2. **Atomic Purchase Engine**:
   - Implement strict transactional purchase flow with balance check, row locks, idempotency key checks, coin deduction, order recording, and entitlement delivery.
3. **Store REST & IPC APIs**:
   - Add `/api/store/products` with category filtering, search, sorting, and pagination.
   - Add `/api/store/products/:id/purchase` supporting `Idempotency-Key`.
   - Add `/api/store/inventory` and `/api/inventory/:id/equip`.
   - Add Admin Store endpoints (`/api/admin/store/*`) with role authorization.
4. **UI Overhaul**:
   - Replace hardcoded store arrays with dynamic API queries.
   - Implement all 10 sub-views, search bar, sort dropdowns, Product Details modal with 3D animation preview, Confirm Purchase modal, and Insufficient Balance flow.
5. **Real KHQR Payment Delivery**:
   - Protect credentials via backend environment variables only.
   - Ensure zero coin credits before verified webhook signature or status inquiry.

---

## 4. Dependency Map

```text
[VORTEX Launcher Store UI]
       │
       ▼ (IPC / HTTP)
[VORTEX Secure API Bridge / Preload]
       │
       ▼
[IPC Handlers / Express REST Server :4000]
       │
   ┌───┴───────────────────────────────┐
   ▼                                   ▼
[StoreService / CapeService]     [CutLuyPaymentService]
   │                                   │ (HMAC-SHA256)
   ▼                                   ▼
[Atomic DB Transactions / SQLite / Drizzle]
   │
   ├─► `products` (Catalog)
   ├─► `user_products` (Entitlements)
   ├─► `coin_wallets` & `coin_transactions` (Ledger)
   └─► `capes` & `/api/minecraft/cape` (In-Game Injection)
```
