import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import {
  Play,
  RotateCw,
  Terminal,
  Server,
  Users,
  Newspaper,
  ChevronRight,
  Cpu,
  Layers,
  Sparkles,
  ExternalLink,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const {
    selectedProfile,
    profiles,
    setSelectedProfile,
    launchGame,
    isLaunching,
    launchProgress,
    gameRunning,
    setShowLogsDrawer,
    showLogsDrawer,
    servers,
    setPatchNotesModalOpen,
    setActiveTab,
    settings,
    addToast,
  } = useLauncherStore();

  const [friends, setFriends] = useState([
    { name: 'Notch_Fan', status: 'In Hypixel Bedwars', isOnline: true },
    { name: 'KravanDev', status: 'Playing Vortex 1.21.4', isOnline: true },
    { name: 'ShadowGamer', status: 'Offline (2h ago)', isOnline: false },
  ]);
  const [newFriendName, setNewFriendName] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    setFriends([...friends, { name: newFriendName.trim(), status: 'Online in Main Menu', isOnline: true }]);
    setNewFriendName('');
    setShowAddFriend(false);
    addToast('success', 'Friend Added', `Added ${newFriendName} to your friends list.`);
  };

  const removeFriend = (name: string) => {
    setFriends(friends.filter(f => f.name !== name));
    addToast('info', 'Friend Removed', `Removed ${name} from friends list.`);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Hero Banner ("VORTEX CLIENT 1.21.4") */}
      <section className="relative rounded-3xl border border-purple-500/30 overflow-hidden p-8 flex flex-col justify-between min-h-[290px] shadow-2xl bg-gradient-to-r from-[#110e20] via-[#161226] to-[#0c0a17]"
        style={{
          backgroundImage: 'radial-gradient(circle at 80% 30%, rgba(168,85,247,0.22) 0%, transparent 60%)',
        }}
      >
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1 rounded-full shadow-glow-purple">
                Next-Gen Experience
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Vortex Engine Ready
              </span>
            </div>

            <h1 className="text-3xl font-black text-white tracking-wide mt-1">
              VORTEX CLIENT <span className="text-pink-400 font-mono text-2xl">1.21.4</span>
            </h1>
            <p className="text-xs text-purple-200/70 max-w-lg leading-relaxed">
              Equipped with Fabric optimization, multiplayer cape injection, custom HUD editor, and ultra-low latency server routing.
            </p>
          </div>

          {/* Quick Config Badges */}
          <div className="flex items-center gap-2">
            {/* Version & Loader Selector */}
            <select
              value={selectedProfile?.id || ''}
              onChange={(e) => {
                const found = profiles.find(p => p.id === e.target.value);
                if (found) setSelectedProfile(found);
              }}
              className="bg-[#18152b] border border-purple-500/30 text-white font-bold text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-pink-500 cursor-pointer shadow-sm"
            >
              {profiles.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.loader.toUpperCase()})
                </option>
              ))}
            </select>

            {/* RAM Pill */}
            <button
              onClick={() => setActiveTab('settings')}
              className="flex items-center gap-1.5 bg-[#18152b] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm"
              title="Click to change RAM in Settings"
            >
              <Cpu className="w-3.5 h-3.5 text-pink-400" />
              <span>{selectedProfile?.ram || settings?.ram || 4} GB RAM</span>
            </button>
          </div>
        </div>

        {/* Lower Banner Actions & Launch Button */}
        <div className="mt-8 pt-4 border-t border-purple-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowLogsDrawer(!showLogsDrawer)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                showLogsDrawer
                  ? 'bg-purple-600 text-white border-purple-400 shadow-glow-purple'
                  : 'bg-[#18152b] text-purple-300 border-purple-500/30 hover:text-white hover:bg-purple-900/30'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>{showLogsDrawer ? 'Hide Game Logs' : 'Game Logs'}</span>
            </button>
          </div>

          {/* Real Big Launch Game Button */}
          <div className="flex flex-col items-end gap-1.5">
            <button
              onClick={() => launchGame()}
              disabled={isLaunching || gameRunning}
              className={`flex items-center gap-3 px-8 py-3.5 rounded-2xl font-black text-sm tracking-wider uppercase transition-all duration-300 shadow-2xl ${
                isLaunching
                  ? 'bg-amber-500 text-black shadow-lg cursor-wait'
                  : gameRunning
                  ? 'bg-emerald-600/80 text-white shadow-glow-green cursor-default'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-glow-green hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {isLaunching ? (
                <>
                  <RotateCw className="w-5 h-5 animate-spin text-black" />
                  <span>{launchProgress?.step || 'LAUNCHING...'}</span>
                </>
              ) : gameRunning ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-white" />
                  <span>GAME RUNNING</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>LAUNCH GAME</span>
                </>
              )}
            </button>

            {isLaunching && (
              <div className="w-48 bg-purple-950/80 rounded-full h-1.5 overflow-hidden border border-purple-500/30">
                <div
                  className="bg-emerald-400 h-full transition-all duration-300"
                  style={{ width: `${launchProgress?.percent || 15}%` }}
                ></div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lower Dashboard Grid (3 Columns) */}
      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Column 1: Latest Updates & News (4 cols) */}
        <section className="col-span-4 bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-purple-500/20 pb-2">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-pink-400" />
                <h3 className="text-xs font-black tracking-wider text-white uppercase">LATEST UPDATES & NEWS</h3>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div
                onClick={() => setPatchNotesModalOpen(true)}
                className="p-3 rounded-xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-500/20 hover:border-pink-500/50 cursor-pointer transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-pink-400 font-bold font-mono">PATCH 1.21.4</span>
                  <span className="text-[10px] text-slate-400">Nov 29, 2026</span>
                </div>
                <h4 className="font-extrabold text-xs text-white mt-1 group-hover:text-pink-300 transition-colors">
                  Multiplayer Capes & Performance Overhaul
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                  Real-time cape rendering across all multiplayer servers with zero FPS drops.
                </p>
              </div>

              <div
                onClick={() => setPatchNotesModalOpen(true)}
                className="p-3 rounded-xl bg-[#171426]/60 hover:bg-purple-900/30 border border-purple-500/15 cursor-pointer transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-purple-400 font-bold font-mono">NEW COSMETICS</span>
                  <span className="text-[10px] text-slate-400">Nov 25, 2026</span>
                </div>
                <h4 className="font-extrabold text-xs text-white mt-1 group-hover:text-pink-300 transition-colors">
                  Nebula Wings & Chroma Skins Added
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                  Check out the featured items in the Store with 25% off during the winter kickoff.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setPatchNotesModalOpen(true)}
            className="w-full mt-4 py-2 bg-purple-950/50 hover:bg-purple-900/40 border border-purple-500/30 rounded-xl text-xs font-bold text-purple-300 hover:text-white transition-all flex items-center justify-center gap-1.5"
          >
            <span>View Full Patch Notes</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* Column 2: Quick Join Servers (4 cols) */}
        <section className="col-span-4 bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-purple-500/20 pb-2">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-black tracking-wider text-white uppercase">QUICK JOIN SERVERS</h3>
              </div>
              <button
                onClick={() => setActiveTab('servers')}
                className="text-[10px] text-purple-400 hover:text-pink-300 font-bold"
              >
                View All
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {servers.slice(0, 3).map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#171426]/70 border border-purple-500/15 hover:border-purple-500/40 transition-all"
                >
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-white">{srv.name}</span>
                    <span className="text-[10px] font-mono text-purple-300/70">{srv.ip}</span>
                    <span className="text-[10px] text-emerald-400 font-mono mt-0.5">
                      {srv.players ? `${srv.players.online.toLocaleString()} online` : 'Online'} • {srv.latency || 28}ms
                    </span>
                  </div>

                  <button
                    onClick={() => launchGame({ ip: srv.ip, port: srv.port })}
                    disabled={isLaunching || gameRunning}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-[10px] uppercase tracking-wider transition-all shadow-glow-green disabled:opacity-50"
                  >
                    JOIN
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setActiveTab('servers')}
            className="w-full mt-4 py-2 bg-purple-950/50 hover:bg-purple-900/40 border border-purple-500/30 rounded-xl text-xs font-bold text-purple-300 hover:text-white transition-all flex items-center justify-center gap-1.5"
          >
            <span>Manage Servers</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* Column 3: Friends Online (4 cols) */}
        <section className="col-span-4 bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-purple-500/20 pb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-black tracking-wider text-white uppercase">FRIENDS ONLINE</h3>
              </div>
              <button
                onClick={() => setShowAddFriend(!showAddFriend)}
                className="text-[10px] text-pink-400 hover:text-pink-300 font-bold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            </div>

            {showAddFriend && (
              <form onSubmit={handleAddFriend} className="mb-3 p-2 rounded-xl bg-purple-950/40 border border-purple-500/30 flex gap-2">
                <input
                  type="text"
                  placeholder="Player username..."
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  className="flex-1 bg-[#0B0B10] border border-purple-500/30 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                  autoFocus
                />
                <button type="submit" className="bg-purple-600 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg">
                  Add
                </button>
              </form>
            )}

            <div className="flex flex-col gap-2">
              {friends.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center justify-between p-2 rounded-xl bg-[#171426]/50 border border-purple-500/10 hover:border-purple-500/30 transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={`https://mc-heads.net/avatar/${f.name}`}
                      alt={f.name}
                      className="w-7 h-7 rounded-md border border-purple-500/30 bg-black/40"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://mc-heads.net/avatar/MHF_Steve';
                      }}
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-white">{f.name}</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${f.isOnline ? 'bg-emerald-400' : 'bg-slate-600'}`}></span>
                      </div>
                      <span className="text-[10px] text-slate-400">{f.status}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => removeFriend(f.name)}
                    className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-1 transition-opacity"
                    title="Remove friend"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-purple-500/20 text-center text-[10px] text-purple-400/70 font-mono">
            {friends.filter(f => f.isOnline).length} of {friends.length} Friends Active
          </div>
        </section>
      </div>
    </div>
  );
};
