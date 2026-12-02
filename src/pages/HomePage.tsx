import React, { useEffect, useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import vortexHeroBanner from '../assets/vortex-hero-banner.jpg';
import {
  Play,
  RotateCw,
  CheckCircle2,
  Gamepad2,
  Settings,
  Server,
  Copy,
} from 'lucide-react';

const POPULAR_SERVERS: Array<{ name: string; ip: string; color: string; badge: string; icon?: string }> = [
  { name: 'MAZER CLUB', ip: 'mazerclub.net', color: 'from-rose-600 to-red-800', badge: 'MC', icon: './assets/mazerclub.jpg' },
  { name: 'DonutSMP', ip: 'donutsmp.net', color: 'from-sky-500 to-blue-700', badge: 'D', icon: './assets/donutsmp.png' },
  { name: 'Minemen Club', ip: 'na.minemen.club', color: 'from-pink-600 to-purple-700', badge: 'M' },
  { name: 'Hoplite', ip: 'hoplite.gg', color: 'from-rose-600 to-red-800', badge: 'HP' },
  { name: 'DonutSMP', ip: 'donutsmp.net', color: 'from-sky-500 to-blue-700', badge: 'D' },
  { name: 'CubeCraft', ip: 'play.cubecraft.net', color: 'from-cyan-500 to-blue-600', badge: 'C' },
];

export const HomePage: React.FC = () => {
  const {
    selectedProfile,
    profiles,
    setSelectedProfile,
    launchGame,
    isLaunching,
    launchProgress,
    gameRunning,
    copyServerIp,
    addToast,
  } = useLauncherStore();

  const [availableVersions, setAvailableVersions] = useState<string[]>([
    '1.21.4', '1.21.3', '1.21.2', '1.21.1', '1.21',
    '1.20.6', '1.20.4', '1.20.2', '1.20.1',
    '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5', '1.12.2', '1.8.9',
  ]);

  useEffect(() => {
    getAPI().versions?.getAvailable?.().then((res: any) => {
      const list = Array.isArray(res) ? res : (res?.versions || []);
      const releases = list
        .filter((v: any) => !v?.type || v.type === 'release')
        .map((v: any) => (typeof v === 'string' ? v : v.id))
        .filter(Boolean);
      if (releases.length > 0) setAvailableVersions(releases);
    }).catch(() => {});
  }, []);

  const handleVersionChange = (version: string) => {
    const match = profiles.find((p) => p.version === version) || selectedProfile;
    if (match) {
      setSelectedProfile({ ...match, version });
      addToast('info', 'Game Version', `Selected Minecraft ${version}`);
    }
  };

  const handleLoaderChange = (loader: string) => {
    if (selectedProfile) {
      setSelectedProfile({ ...selectedProfile, loader: loader as any });
      addToast('info', 'Mod Loader', `Selected ${loader.toUpperCase()}`);
    }
  };

  return (
    <div className="flex-1 bg-[#09080f] overflow-y-auto flex flex-col select-none animate-fade-in">
      {/* HERO SECTION */}
      <section className="relative w-full min-h-[430px] flex flex-col justify-between overflow-hidden border-b border-purple-500/20">
        <img
          src={vortexHeroBanner}
          alt="VORTEX CLIENT Hero"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-[#09080f]" />

        {/* Top Status Row */}
        <div className="relative z-10 flex items-center justify-between px-5 pt-4">
          <div className="flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-emerald-500/40 px-3 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-bold text-emerald-300">Online</span>
          </div>
          <span className="text-[11px] font-bold italic text-purple-200/90 drop-shadow">
            Better Experience!
          </span>
        </div>

        {/* Bottom Floating Control Dock */}
        <div className="relative z-10 flex flex-col items-center justify-end pb-7 px-4 mt-auto">
          <div className="flex flex-wrap items-center justify-center gap-3 bg-[#150c24]/85 backdrop-blur-xl border border-purple-500/40 rounded-2xl p-2.5 shadow-[0_0_40px_rgba(168,85,247,0.35)]">
            {/* GAME VERSION */}
            <div className="flex items-center gap-2.5 bg-[#0e0918]/90 border border-purple-500/30 rounded-xl px-3.5 py-2">
              <div className="w-7 h-7 rounded-lg bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-300">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black uppercase tracking-wider text-purple-300/70">
                  GAME VERSION
                </span>
                <select
                  value={selectedProfile?.version || '1.21.4'}
                  onChange={(e) => handleVersionChange(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer pr-2"
                >
                  {availableVersions.map((ver) => (
                    <option key={ver} value={ver} className="bg-[#12101c]">
                      Minecraft {ver}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* MOD LOADER */}
            <div className="flex items-center gap-2.5 bg-[#0e0918]/90 border border-purple-500/30 rounded-xl px-3.5 py-2">
              <div className="w-7 h-7 rounded-lg bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-300">
                <Settings className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black uppercase tracking-wider text-purple-300/70">
                  MOD LOADER
                </span>
                <select
                  value={selectedProfile?.loader || 'fabric'}
                  onChange={(e) => handleLoaderChange(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer pr-2"
                >
                  <option value="fabric" className="bg-[#12101c]">Fabric 0.20.1</option>
                  <option value="vanilla" className="bg-[#12101c]">Vanilla</option>
                  <option value="forge" className="bg-[#12101c]">Forge</option>
                </select>
              </div>
            </div>

            {/* BIG PLAY BUTTON */}
            <button
              onClick={() => launchGame()}
              disabled={isLaunching || gameRunning}
              className={`flex items-center justify-center gap-2.5 px-10 py-3 rounded-xl font-black text-base uppercase tracking-widest transition-all duration-200 ${
                isLaunching
                  ? 'bg-amber-500 text-black cursor-wait'
                  : gameRunning
                  ? 'bg-emerald-500 text-black cursor-default shadow-[0_0_25px_rgba(34,197,94,0.5)]'
                  : 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-purple-600 hover:from-fuchsia-400 hover:to-purple-500 text-white shadow-[0_0_28px_rgba(236,72,153,0.65)] hover:scale-[1.03] active:scale-[0.98]'
              }`}
            >
              {isLaunching ? (
                <>
                  <RotateCw className="w-5 h-5 animate-spin" />
                  <span className="text-xs">{launchProgress?.step || 'LAUNCHING...'}</span>
                </>
              ) : gameRunning ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>RUNNING</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>PLAY</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* POPULAR SERVERS SECTION */}
      <section className="p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-200">
            <Server className="w-3.5 h-3.5 text-purple-400" />
            <span>POPULAR SERVERS</span>
          </div>
          <span className="text-[11px] text-slate-400 font-semibold">Click to Copy IP</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {POPULAR_SERVERS.map((srv) => (
            <div
              key={srv.ip}
              onClick={() => copyServerIp(srv.ip)}
              className="flex items-center justify-between p-3 rounded-xl bg-[#110f1b] hover:bg-[#191529] border border-purple-500/20 hover:border-purple-400/60 cursor-pointer transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg bg-gradient-to-br ${srv.color} flex items-center justify-center text-white font-black text-xs shadow-md flex-shrink-0 overflow-hidden`}
                >
                  {srv.icon ? (
                    <img src={srv.icon} alt={srv.name} className="w-full h-full object-cover" />
                  ) : (
                    srv.badge
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white truncate">{srv.name}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 truncate">{srv.ip}</span>
                </div>
              </div>
              <Copy className="w-3.5 h-3.5 text-slate-500 group-hover:text-purple-300 transition-colors flex-shrink-0" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
