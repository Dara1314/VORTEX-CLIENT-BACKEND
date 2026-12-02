import React, { useEffect } from 'react';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopUpModal } from './components/TopUpModal';
import { AccountModal } from './components/AccountModal';
import { PatchNotesModal } from './components/PatchNotesModal';
import { GameLogsDrawer } from './components/GameLogsDrawer';
import { useLauncherStore } from './store/useLauncherStore';
import { getAPI } from './services/api';

// Pages
import { HomePage } from './pages/HomePage';
import { TitleScreenPage } from './pages/TitleScreenPage';
import { VersionsPage } from './pages/VersionsPage';
import { FabricPage } from './pages/FabricPage';
import { ModManagerPage } from './pages/ModManagerPage';
import { ResourcePacksPage } from './pages/ResourcePacksPage';
import { ShadersPage } from './pages/ShadersPage';
import { ModpacksPage } from './pages/ModpacksPage';
import { PluginsPage } from './pages/PluginsPage';
import { DataPacksPage } from './pages/DataPacksPage';
import { CosmeticsPage } from './pages/CosmeticsPage';
import { ServersPage } from './pages/ServersPage';
import { ScreenshotsPage } from './pages/ScreenshotsPage';
import { StorePage } from './pages/StorePage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  const {
    activeTab,
    loadAccounts,
    loadProfiles,
    loadCapes,
    loadMods,
    loadServers,
    loadScreenshots,
    loadWallet,
    loadSettings,
    appendLog,
    addToast,
  } = useLauncherStore();

  useEffect(() => {
    // Initial startup data loading
    loadAccounts();
    loadProfiles();
    loadCapes();
    loadMods();
    loadServers();
    loadScreenshots();
    loadWallet();
    loadSettings();

    // Auto-reconcile any completed CutLuy payments on startup
    getAPI().store.reconcilePayments?.().then((res: any) => {
      if (res?.reconciled > 0) {
        loadWallet();
        addToast('success', 'V-Coins Credited', 'Completed KHQR top-up payment was automatically credited!');
      }
    }).catch(() => {});

    // Listen to real game engine IPC events
    const api = getAPI();

    const unsubProgress = api.launch.onProgress?.((data: any) => {
      useLauncherStore.setState({ launchProgress: data });
    });

    const unsubLog = api.launch.onLog?.((log: string) => {
      appendLog(log);
    });

    const unsubStarted = api.launch.onStarted?.((data: any) => {
      useLauncherStore.setState({ gameRunning: true, isLaunching: false, launchProgress: null });
      addToast('success', 'Game Running', `Minecraft 1.21.4 started successfully (PID: ${data?.pid || 'Active'})`);
    });

    const unsubStopped = api.launch.onStopped?.((data: any) => {
      useLauncherStore.setState({ gameRunning: false, isLaunching: false, launchProgress: null });
      addToast('info', 'Game Closed', `Minecraft closed (exit code: ${data?.code ?? 0})`);
    });

    return () => {
      unsubProgress?.();
      unsubLog?.();
      unsubStarted?.();
      unsubStopped?.();
    };
  }, []);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage />;
      case 'title-screen':
        return <TitleScreenPage />;
      case 'versions':
        return <VersionsPage />;
      case 'fabric':
        return <FabricPage />;
      case 'mods':
        return <ModManagerPage />;
      case 'resourcepacks':
        return <ResourcePacksPage />;
      case 'shaders':
        return <ShadersPage />;
      case 'modpacks':
        return <ModpacksPage />;
      case 'plugins':
        return <PluginsPage />;
      case 'datapacks':
        return <DataPacksPage />;
      case 'cosmetics':
        return <CosmeticsPage />;
      case 'servers':
        return <ServersPage />;
      case 'screenshots':
        return <ScreenshotsPage />;
      case 'store':
        return <StorePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <CosmeticsPage />;
    }
  };

  return (
    <div className="relative w-screen h-screen flex flex-col bg-[#0B0B10] text-slate-100 overflow-hidden font-sans">
      {/* 48px Frameless Top Bar */}
      <TitleBar />

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {renderActiveTab()}
        </main>
      </div>

      {/* Slide-out Game Console Logs Drawer */}
      <GameLogsDrawer />

      {/* Floating Modals */}
      <TopUpModal />
      <AccountModal />
      <PatchNotesModal />

      {/* Global Notifications Toast Container */}
      <ToastContainer />
    </div>
  );
};
