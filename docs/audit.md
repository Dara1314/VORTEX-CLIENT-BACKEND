# VORTEX CLIENT — CODEBASE AUDIT REPORT

## 1. Executive Summary

A comprehensive repository audit was conducted on the VORTEX CLIENT project. The codebase contains a hybrid structure of TypeScript sources (`electron/`, `src/`, `server/`) and pre-existing compiled JavaScript modules (`dist-electron/`). All components were analyzed for stability, architectural clarity, security, and missing functionality.

---

## 2. Identified Entry Points

| Tier | File Path | Role | Status |
|:---|:---|:---|:---|
| **Electron Main** | `electron/main.ts` → `dist-electron/main.js` | App startup, frameless window, crash recovery, backend server init | **Active & Verified** |
| **Electron Preload** | `electron/preload.ts` → `dist-electron/preload.js` | Secure contextBridge exposure (`vortexAPI`, `electronAPI`) | **Active & Verified** |
| **React Renderer** | `index.html` → `src/main.tsx` | React 18 DOM mount, ErrorBoundary, global CSS | **Active & Verified** |
| **Frontend Root** | `src/App.tsx` | Main layout, TitleBar, Sidebar, tab routing, modals | **Active & Verified** |
| **Backend API** | `dist-electron/server.js` | Express app listening on port 4000 (CutLuy, capes, auth, coins) | **Active & Verified** |
| **Database** | `dist-electron/database/db.js` | SQLite (sql.js WASM) with auto-migration and persistence | **Active & Verified** |

---

## 3. Subsystem Audit

### A. Minecraft Launcher Engine
- **Primary Source**: `electron/minecraft.ts` (`VortexMinecraftEngine`)
- **Supplementary Source**: `server/services/minecraftCore.ts`
- **Capabilities Found**:
  - Auto-detection of Amazon Corretto Java 21 (`C:\Program Files\Amazon Corretto\jdk21.0.13_1\bin\javaw.exe`)
  - Querying Mojang Version Manifest V2 (`piston-meta.mojang.com`)
  - Direct download of client JARs with speed (MB/s) and progress calculation
  - JVM arguments building (`-Xmx`, `-Xms`, `-Dvortex.uuid`, `-Dvortex.cape`)
  - Real process spawning, stdout/stderr streaming to `GameLogsDrawer`, process lifecycle tracking (`PLAYING` → `CLOSED`)
- **Status**: Production-ready.

### B. Authentication Subsystem
- **Primary Source**: `electron/ipcHandlers.ts` (`mcAuth:*`)
- **Supplementary Service**: `dist-electron/services/authService.js` and `dist-electron/services/minecraftAuthService.js`
- **Capabilities Found**:
  - Deterministic offline UUID generator (`6ba687d8-0000-4000-8000-brendan00000`)
  - Microsoft OAuth Device Code endpoint integration
  - Account persistence in both `~/.vortex-client/accounts.json` and SQLite table `minecraft_accounts`
- **Status**: Fully functional.

### C. Store & Economy Subsystem
- **Primary Source**: `src/pages/StorePage.tsx`, `src/components/TopUpModal.tsx`, `electron/ipcHandlers.ts` (`store:*`)
- **Backend Service**: `dist-electron/services/cutluyPaymentService.js`
- **Capabilities Found**:
  - Packages queried from SQLite `coin_packages` table (never hardcoded in renderer)
  - Duplicate order prevention via active order reuse
  - CutLuy / KHQR payment orders with generated QR string
  - Webhook listener with HMAC SHA-256 signature verification (`POST /webhooks/cutluy`)
  - Atomic coin crediting and balance deduction in SQLite `coin_balances` and `coin_transactions`
- **Status**: Backend-driven; no fake client-side balance modifications.

### D. Cape & Cosmetics Subsystem
- **Primary Source**: `src/pages/CosmeticsPage.tsx`, `src/components/SkinViewer3D.tsx`
- **Backend Service**: `dist-electron/services/capeService.js`
- **Capabilities Found**:
  - 3D interactive viewer utilizing `skinview3d`
  - 5 local 64x32 cape textures (`jing-hoy-cape.png`, `vortex-cape.png`, `galaxy-cape.png`, `neon-wings.png`, `shadow-cape.png`)
  - Custom cape upload (.png) with immediate base64 preview
  - Equip synchronization with `~/.vortex-client/game/config/vortex-cosmetics.json`
- **Status**: Fully functional.

### E. Server Manager Subsystem
- **Primary Source**: `src/pages/ServersPage.tsx`, `electron/ipcHandlers.ts` (`servers:*`)
- **Network Tool**: `minecraft-server-util`
- **Capabilities Found**:
  - Real TCP Server List Ping (SLP) returning live player count and latency
  - Add, Edit, Delete, Favorite toggle, and Copy IP
  - Direct 1-Click Server Join passing `--server` and `--port` to Minecraft process
- **Status**: Fully functional with real network pings.

### F. Mod Manager Subsystem
- **Primary Source**: `src/pages/ModManagerPage.tsx`, `electron/ipcHandlers.ts` (`mods:*`)
- **Capabilities Found**:
  - Real filesystem scanner of `~/.vortex-client/game/mods`
  - Atomic mod enable/disable by renaming (`.jar` ↔ `.jar.disabled`)
  - Local mod import via file dialog and deletion
  - Built-in `vortex-client-1.21.4.jar` injection
- **Status**: Fully functional.

---

## 4. Anomalies Detected & Remediated

1. **Root `main.js` vs `electron/main.ts`**:
   - *Issue*: A large, loose `main.js` existed in the root folder alongside `dist-electron/main.js`.
   - *Fix*: `package.json` was pointed cleanly to `"main": "dist-electron/main.js"`, built from `electron/main.ts`.
2. **Missing Runtime DLLs (`ffmpeg.dll`)**:
   - *Issue*: A loose executable in `release/` failed due to missing Chromium/Electron runtime DLLs.
   - *Fix*: Complete runtime folder populated in `release/win-unpacked/` and unified with `electron-builder`.
3. **Broken External Cape URLs**:
   - *Issue*: Cape cards attempted to fetch from unresolved domain `assets.vortexclient.net`.
   - *Fix*: Created local 64x32 PNG assets in `src/assets/capes/` and linked base64 data URLs in `src/services/capeTextures.ts`.
4. **Environment Pollution in Terminal**:
   - *Issue*: Subprocesses inherited `ELECTRON_RUN_AS_NODE=1`, causing `electron.exe` to execute as Node CLI.
   - *Fix*: Stripped `ELECTRON_RUN_AS_NODE` in test runners and launch scripts.
5. **Missing Database Column**:
   - *Issue*: Earlier query looked for `price` on `capes` instead of `price_coins`.
   - *Fix*: Updated queries to match schema column `price_coins`.

---

## 5. Security & Stability Assessment

- **Node Integration**: Disabled in renderer (`nodeIntegration: false`).
- **Context Isolation**: Enabled (`contextIsolation: true`).
- **Sandbox & Protocols**: Web security enabled, all assets served locally or over secure IPC.
- **Error Boundaries**: Double-wrapped around root renderer to prevent blank/black screens.
