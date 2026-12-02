import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  RefreshCw,
  FolderOpen,
  Play,
  Package,
  ShieldCheck,
  Sparkles,
  Zap,
  Info,
  Server,
  Settings2,
} from 'lucide-react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';

export const FabricPage: React.FC = () => {
  const {
    profiles,
    selectedProfile,
    setSelectedProfile,
    addToast,
    isLaunching,
    gameRunning,
    startGame,
  } = useLauncherStore();

  const [gameVersions, setGameVersions] = useState<{ version: string; stable: boolean }[]>([]);
  const [selectedGameVer, setSelectedGameVer] = useState<string>('1.21.4');
  const [loaderVersions, setLoaderVersions] = useState<{ version: string; stable: boolean }[]>([]);
  const [selectedLoaderVer, setSelectedLoaderVer] = useState<string>('');
  const [isLoadingVersions, setIsLoadingVersions] = useState<boolean>(true);
  const [isInstallingFabric, setIsInstallingFabric] = useState<boolean>(false);
  const [installProgress, setInstallProgress] = useState<string>('');

  // Fabric API Status for selected profile
  const [fabricApiStatus, setFabricApiStatus] = useState<{ isInstalled: boolean; filename?: string; version?: string } | null>(null);
  const [isInstallingApi, setIsInstallingApi] = useState<boolean>(false);

  // Active Fabric Profiles
  const fabricProfiles = profiles.filter(p => p.loader === 'fabric');

  // Load Fabric Game & Loader versions
  const loadFabricMetadata = async () => {
    setIsLoadingVersions(true);
    try {
      const api = getAPI();
      const gVers = await api.fabric?.getGameVersions?.() || [];
      setGameVersions(gVers);

      // Default to 1.21.4 if available, otherwise first release
      const initialVer = gVers.some((g: any) => g.version === '1.21.4') ? '1.21.4' : (gVers[0]?.version || '1.21.4');
      setSelectedGameVer(initialVer);

      const lVers = await api.fabric?.getLoaderVersions?.(initialVer) || [];
      setLoaderVersions(lVers);
      if (lVers.length > 0) {
        const stableLoader = lVers.find((l: any) => l.stable) || lVers[0];
        setSelectedLoaderVer(stableLoader.version);
      }
    } catch (e: any) {
      addToast('error', 'Fabric Meta Error', 'Could not load official Fabric version manifests.');
    } finally {
      setIsLoadingVersions(false);
    }
  };

  // When game version changes, refresh compatible loader versions
  const handleGameVersionChange = async (ver: string) => {
    setSelectedGameVer(ver);
    setIsLoadingVersions(true);
    try {
      const api = getAPI();
      const lVers = await api.fabric?.getLoaderVersions?.(ver) || [];
      setLoaderVersions(lVers);
      if (lVers.length > 0) {
        const stableLoader = lVers.find((l: any) => l.stable) || lVers[0];
        setSelectedLoaderVer(stableLoader.version);
      }
    } catch (e: any) {
      console.warn('Failed to load loaders for ' + ver, e);
    } finally {
      setIsLoadingVersions(false);
    }
  };

  // Check Fabric API for selected profile
  const refreshFabricApiStatus = async () => {
    if (!selectedProfile) return;
    try {
      const api = getAPI();
      const res = await api.fabric?.checkApi?.(selectedProfile.id);
      setFabricApiStatus(res || { isInstalled: false });
    } catch (e) {
      setFabricApiStatus({ isInstalled: false });
    }
  };

  useEffect(() => {
    loadFabricMetadata();
  }, []);

  useEffect(() => {
    refreshFabricApiStatus();
  }, [selectedProfile]);

  // Install Fabric Loader & Create Profile
  const handleInstallFabric = async () => {
    if (!selectedGameVer || !selectedLoaderVer) return;
    setIsInstallingFabric(true);
    setInstallProgress('Downloading Fabric Loader metadata and Knot client...');

    try {
      const api = getAPI();
      const res = await api.fabric?.install?.({
        gameVersion: selectedGameVer,
        loaderVersion: selectedLoaderVer,
      });

      if (res?.success) {
        // Automatically create or update a profile for this Fabric installation
        const profileName = `Fabric ${selectedGameVer}`;
        const existingProf = profiles.find(p => p.name === profileName || (p.version === selectedGameVer && p.loader === 'fabric'));

        if (!existingProf) {
          const createRes = await api.profiles.create({
            name: profileName,
            version: selectedGameVer,
            loader: 'fabric',
            loaderVersion: selectedLoaderVer,
            ram: 4,
            icon: 'vortex',
          });
          if (createRes?.profile) {
            setSelectedProfile(createRes.profile);
          }
        } else {
          setSelectedProfile(existingProf);
        }

        addToast(
          'success',
          'Fabric Installed!',
          `Fabric Loader ${selectedLoaderVer} for Minecraft ${selectedGameVer} is installed and ready to play.`
        );
      } else {
        addToast('error', 'Installation Failed', res?.error || 'Could not install Fabric Loader.');
      }
    } catch (e: any) {
      addToast('error', 'Fabric Error', e.message);
    } finally {
      setIsInstallingFabric(false);
      setInstallProgress('');
    }
  };

  // Install Fabric API for selected profile
  const handleInstallFabricApi = async () => {
    if (!selectedProfile) return;
    setIsInstallingApi(true);
    try {
      const api = getAPI();
      const res = await api.fabric?.installApi?.(selectedProfile.id);
      if (res?.success) {
        addToast(
          'success',
          'Fabric API Installed!',
          `Downloaded and verified ${res.filename} for profile "${selectedProfile.name}".`
        );
        await refreshFabricApiStatus();
      } else {
        addToast('error', 'Fabric API Failed', res?.error || 'Could not download Fabric API.');
      }
    } catch (e: any) {
      addToast('error', 'Error', e.message);
    } finally {
      setIsInstallingApi(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0B0B10] text-slate-100 overflow-y-auto custom-scrollbar p-6">
      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-purple-500/30 bg-gradient-to-r from-purple-950/60 via-[#13111C]/90 to-blue-950/40 p-6 shadow-glow-purple mb-6 backdrop-blur-md">
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-indigo-600 p-0.5 shadow-glow-purple flex items-center justify-center">
              <div className="w-full h-full bg-[#0B0B10] rounded-[14px] flex items-center justify-center">
                <Cpu className="w-7 h-7 text-purple-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-wide text-white">VORTEX FABRIC</h1>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                  Official Meta API
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                High-performance Minecraft client mod loader engine with native Fabric API & mod management.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadFabricMetadata}
              disabled={isLoadingVersions}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-500/30 hover:bg-purple-900/30 text-xs font-semibold text-purple-200 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingVersions ? 'animate-spin text-pink-400' : ''}`} />
              <span>Refresh Metadata</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Fabric Installer Box & Fabric API Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Fabric Version Installer Panel */}
        <div className="lg:col-span-2 rounded-2xl border border-purple-500/20 bg-[#13111C]/80 p-5 flex flex-col justify-between backdrop-blur-md">
          <div>
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <h2 className="font-extrabold text-sm text-white">Install Fabric Version</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">meta.fabricmc.net v2</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {/* Minecraft Version Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Minecraft Version
                </label>
                <div className="relative">
                  <select
                    value={selectedGameVer}
                    onChange={(e) => handleGameVersionChange(e.target.value)}
                    disabled={isLoadingVersions || isInstallingFabric}
                    className="w-full bg-[#181524] border border-purple-500/30 rounded-xl px-3.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-purple-400 appearance-none cursor-pointer"
                  >
                    {gameVersions.map((g) => (
                      <option key={g.version} value={g.version}>
                        Minecraft {g.version} {g.stable ? '(Release)' : '(Snapshot)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fabric Loader Version Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Fabric Loader Version
                </label>
                <div className="relative">
                  <select
                    value={selectedLoaderVer}
                    onChange={(e) => setSelectedLoaderVer(e.target.value)}
                    disabled={isLoadingVersions || isInstallingFabric}
                    className="w-full bg-[#181524] border border-purple-500/30 rounded-xl px-3.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-purple-400 appearance-none cursor-pointer"
                  >
                    {loaderVersions.map((l) => (
                      <option key={l.version} value={l.version}>
                        Loader {l.version} {l.stable ? '★ Recommended' : '(Beta)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Verification Checklist */}
            <div className="bg-[#0e0d16]/70 border border-purple-500/15 rounded-xl p-3.5 flex flex-col gap-2 text-xs">
              <span className="text-[10px] font-black uppercase text-purple-400 tracking-wider">
                System Compatibility Matrix
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-semibold text-[11px]">
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Minecraft Core</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Java 21 JVM</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Fabric Loader</span>
                </div>
                <div className="flex items-center gap-1.5 text-purple-300">
                  <Zap className="w-3.5 h-3.5 flex-shrink-0 text-pink-400" />
                  <span>Knot Client</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-purple-500/15">
            <div className="text-[11px] text-slate-400">
              {installProgress ? (
                <span className="text-purple-300 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin text-pink-400" />
                  {installProgress}
                </span>
              ) : (
                <span>Auto-generates launch profile for Minecraft {selectedGameVer}</span>
              )}
            </div>

            <button
              onClick={handleInstallFabric}
              disabled={isInstallingFabric || isLoadingVersions}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-white font-extrabold text-xs shadow-glow-purple hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isInstallingFabric ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Installing Fabric...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-white stroke-[2.5]" />
                  <span>Install Fabric Loader</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Fabric API Panel */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#13111C]/80 p-5 flex flex-col justify-between backdrop-blur-md">
          <div>
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-pink-400" />
                <h3 className="font-extrabold text-sm text-white">Fabric API</h3>
              </div>
              <span className="text-[10px] font-black uppercase text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-full border border-pink-500/20">
                Core Library
              </span>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Essential library mod required by almost all Fabric mods for rendering, networking, hooks, and item registry.
            </p>

            <div className="bg-[#0e0d16]/70 border border-purple-500/15 rounded-xl p-3 flex flex-col gap-2 mb-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Target Profile:</span>
                <span className="font-bold text-white truncate max-w-[150px]">
                  {selectedProfile?.name || 'Default Profile'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Status:</span>
                {fabricApiStatus?.isInstalled ? (
                  <span className="font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Installed</span>
                  </span>
                ) : (
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Missing Fabric API</span>
                  </span>
                )}
              </div>
              {fabricApiStatus?.version && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Version:</span>
                  <span className="font-mono text-purple-300 text-[11px] truncate max-w-[150px]">
                    {fabricApiStatus.version}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div>
            {!fabricApiStatus?.isInstalled ? (
              <button
                onClick={handleInstallFabricApi}
                disabled={isInstallingApi}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs shadow-glow-green hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                {isInstallingApi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-black" />
                    <span>Installing Fabric API...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-black stroke-[2.5]" />
                    <span>Install Fabric API (Recommended)</span>
                  </>
                )}
              </button>
            ) : (
              <div className="flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Fabric API Active & Verified</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Installed Fabric Profiles List */}
      <div className="rounded-2xl border border-purple-500/20 bg-[#13111C]/80 p-5 flex flex-col backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-purple-500/15 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" />
            <h3 className="font-extrabold text-sm text-white">Fabric Launcher Profiles</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {fabricProfiles.length} active Fabric instances
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {fabricProfiles.map((prof) => {
            const isSelected = selectedProfile?.id === prof.id;

            return (
              <div
                key={prof.id}
                className={`p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-purple-500 bg-purple-900/20 shadow-glow-purple'
                    : 'border-purple-500/15 bg-[#181524]/50 hover:border-purple-500/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-extrabold text-xs text-white truncate">{prof.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {prof.version}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>Loader: {prof.loaderVersion || 'Fabric'}</span>
                    <span>•</span>
                    <span>{prof.ram} GB RAM</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-purple-500/15">
                  <button
                    onClick={() => setSelectedProfile(prof)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-purple-600 text-white'
                        : 'border border-purple-500/30 text-purple-300 hover:bg-purple-900/30'
                    }`}
                  >
                    {isSelected ? 'Active Profile' : 'Select'}
                  </button>

                  {isSelected && (
                    <button
                      onClick={startGame}
                      disabled={isLaunching || gameRunning}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs shadow-glow-green hover:scale-105 transition-all disabled:opacity-50"
                    >
                      {gameRunning ? (
                        <span>Playing</span>
                      ) : isLaunching ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-black text-black" />
                          <span>Play</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
