# VORTEX CLIENT — SYSTEM ARCHITECTURE

## 1. System Overview

VORTEX CLIENT is a desktop Minecraft Java Edition launcher and gaming platform built with:
- **Desktop Runtime**: Electron 33 (Chromium + Node.js)
- **Frontend Framework**: React 18, TypeScript 5.7, Vite 6, Tailwind CSS 3.4
- **State Management**: Zustand 5
- **3D Graphics**: Three.js & `skinview3d` for real-time 3D Minecraft character and animated cape preview
- **Minecraft Core**: Custom process engine (`electron/minecraft.ts`) with Mojang manifest v2 parsing, Java 21 detection, and process management
- **Networking**: `minecraft-server-util` for Minecraft Server List Ping (SLP) over TCP
- **Local Database**: SQLite (via WebAssembly `sql.js`), persisted to `%APPDATA%/VortexClient/data/vortex.db`
- **Backend API**: Embedded Express REST & webhook server on `http://localhost:4000`
- **Payment Gateway**: CutLuy / KHQR payment integration with HMAC SHA-256 webhook signature verification

---

## 2. Process Model & Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    REACT RENDERER PROCESS                   │
│  (Zustand Store, Pages, Components, SkinViewer3D, Router)   │
└──────────────────────────────▲──────────────────────────────┘
                               │
                contextBridge.exposeInMainWorld
                 vortexAPI / electronAPI
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    PRELOAD SCRIPT (preload.ts)               │
│  - contextIsolation = true                                  │
│  - nodeIntegration = false                                  │
│  - Whitelisted typed IPC invokes & event listeners          │
└──────────────────────────────▲──────────────────────────────┘
                               │
                        ipcRenderer / ipcMain
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    ELECTRON MAIN PROCESS                    │
│                                                             │
│  ┌───────────────────────┐     ┌─────────────────────────┐  │
│  │   VortexMinecraft     │     │   SQLite Database       │  │
│  │   Engine              │     │   (users, accounts,     │  │
│  │   (launch, kill, logs)│     │   capes, orders)        │  │
│  └───────────────────────┘     └─────────────────────────┘  │
│                                                             │
│  ┌───────────────────────┐     ┌─────────────────────────┐  │
│  │   Express REST Server │     │   CutLuy Payment        │  │
│  │   (Port 4000)         │     │   Service & Webhooks    │  │
│  └───────────────────────┘     └─────────────────────────┘  │
└──────────────────────────────▲──────────────────────────────┘
                               │
                     child_process.spawn
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                MINECRAFT JAVA EDITION PROCESS               │
│  (C:\Program Files\Amazon Corretto\jdk21.0.13_1\bin\javaw)  │
│  - Custom JVM flags: -Dvortex.uuid, -Dvortex.cape           │
│  - Injected Vortex Cosmetics mod jar in game/mods           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Directory Layout

```
VORTEX CLIENT/
├── build/                      # Build icons & assets (.ico, .png)
├── data/
│   ├── capes/                  # Cape textures and catalog
│   ├── cosmetics/              # Built-in vortex-cosmetics-1.0.0.jar mod
│   └── vortex.db               # Local SQLite database template
├── dist/                       # Vite production renderer bundle (HTML, JS, CSS)
├── dist-electron/              # Compiled Electron main, preload, and services
├── docs/                       # Project documentation & audit reports
├── electron/                   # Electron TypeScript source files
│   ├── ipcHandlers.ts          # IPC bridge between Renderer and Node services
│   ├── main.ts                 # Electron application lifecycle & window creation
│   ├── minecraft.ts            # Minecraft Java download & launch engine
│   └── preload.ts              # Secure contextBridge exposure
├── release/                    # Packaged installers (NSIS, Portable, win-unpacked)
├── server/                     # Server routes & legacy core services
├── src/                        # React TypeScript source files
│   ├── assets/                 # Local images, banners, and 64x32 cape textures
│   ├── components/             # Reusable UI components (TitleBar, Sidebar, Modals)
│   ├── pages/                  # Tab views (Home, Versions, Mods, Cosmetics, Store...)
│   ├── services/               # Frontend API bridges and texture providers
│   ├── store/                  # Zustand state store (useLauncherStore.ts)
│   └── types/                  # TypeScript interface definitions
├── package.json                # Project configuration, dependencies, and build settings
└── vite.config.ts              # Vite bundle configuration with base: './'
```

---

## 4. Key Systems and Data Flows

### A. Authentication & Player Management
- Supports Offline/Dev accounts with deterministic UUIDs: `MD5/Hash(username) -> UUIDv4 format`.
- Supports official Microsoft OAuth Device Code login (`login.live.com`).
- Accounts persisted in `accounts.json` and SQLite table `minecraft_accounts`.

### B. Minecraft Launch Engine
1. **Account Check**: Validates UUID and username.
2. **Java Validation**: Detects and validates Java 21 binary using `spawnSync(java, ['-version'])`.
3. **Version Check**: Resolves release/snapshot version; fetches manifest v2 if missing.
4. **Client JAR Download**: Downloads from Mojang CDN with byte-accurate progress and speed calculation.
5. **Cosmetics Injection**: Copies `vortex-cosmetics-1.0.0.jar` into `~/.vortex-client/game/mods/` and writes `config/vortex-cosmetics.json`.
6. **JVM Arguments**: Allocates configured RAM (`-Xmx{ram}G -Xms1G`), sets UTF-8 encoding and `-Dvortex.uuid`, `-Dvortex.cape`.
7. **Child Process**: Spawns Java VM, streams stdout/stderr to renderer, updates state `PLAYING`, and emits exit code on termination (`CLOSED`).

### C. Digital Economy & Payment Processing
- Packages loaded from SQLite `coin_packages` table.
- Payment orders generated via `CutLuyPaymentService` with real KHQR / CutLuy QR strings and unique order IDs (`VTX-YYYYMMDD-XXXXXX`).
- Duplicate active orders prevented by idempotency checks.
- Incoming webhooks validated using HMAC SHA-256 before crediting user balances.
- All balance deductions and item ownership changes are atomic SQLite database transactions.
