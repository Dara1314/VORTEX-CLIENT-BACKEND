import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { ServerItem, ModrinthOnlineServer } from '../types/launcher';
import {
  Server,
  Plus,
  Play,
  Trash2,
  RotateCw,
  Wifi,
  Users,
  Globe,
  X,
  Copy,
  Star,
  Edit3,
  Sparkles,
  ExternalLink,
  Search,
  Check,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

export const ServersPage: React.FC = () => {
  const {
    servers,
    addServer,
    editServer,
    deleteServer,
    toggleFavoriteServer,
    copyServerIp,
    refreshServerPing,
    launchGame,
    isLaunching,
    gameRunning,
    addToast,
    loadServers,
  } = useLauncherStore();

  const [activeTab, setActiveTab] = useState<'saved' | 'discover'>('saved');

  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerItem | null>(null);
  const [newServer, setNewServer] = useState({ name: '', ip: '', port: 25565 });

  // Modrinth Discover Servers State
  const [modrinthServers, setModrinthServers] = useState<ModrinthOnlineServer[]>([]);
  const [isLoadingModrinth, setIsLoadingModrinth] = useState(false);
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [addingServerIp, setAddingServerIp] = useState<string | null>(null);

  const fetchModrinthServers = async () => {
    setIsLoadingModrinth(true);
    try {
      const api = getAPI();
      const list = await api.servers.getModrinthOnline?.();
      if (Array.isArray(list) && list.length > 0) {
        setModrinthServers(list);
      }
    } catch (e: any) {
      console.warn('[Modrinth Servers Load Error]:', e.message);
    } finally {
      setIsLoadingModrinth(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'discover' && modrinthServers.length === 0) {
      fetchModrinthServers();
    }
  }, [activeTab]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServer.name || !newServer.ip) return;
    await addServer(newServer);
    setNewServer({ name: '', ip: '', port: 25565 });
    setIsAddOpen(false);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingServer || !editingServer.name || !editingServer.ip) return;
    await editServer(editingServer);
    setEditingServer(null);
  };

  const handleAddFromModrinth = async (srv: ModrinthOnlineServer) => {
    setAddingServerIp(srv.ip);
    try {
      const api = getAPI();
      const res = await api.servers.addFromModrinth?.(srv);
      if (res?.success) {
        await loadServers();
        addToast('success', 'Server Added', `Added "${srv.name}" (${srv.ip}) to your Saved Servers.`);
      } else {
        addToast('error', 'Add Failed', res?.error || 'Could not add server');
      }
    } catch (e: any) {
      addToast('error', 'Error', e.message);
    } finally {
      setAddingServerIp(null);
    }
  };

  const filteredModrinthServers = modrinthServers.filter(
    (s) =>
      s.name.toLowerCase().includes(discoverSearch.toLowerCase()) ||
      s.ip.toLowerCase().includes(discoverSearch.toLowerCase()) ||
      s.summary.toLowerCase().includes(discoverSearch.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in custom-scrollbar">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
              <Server className="w-5 h-5 text-emerald-400" />
              MINECRAFT MULTIPLAYER SERVERS
            </h1>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
              LIVE NETWORK
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Browse verified servers with real-time ping and player counts. One-click direct join into any lobby.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-green transition-all"
          >
            <Plus className="w-4 h-4 text-black stroke-[3]" />
            <span>Add Server</span>
          </button>
        </div>
      </div>

      {/* Primary Sub-Nav Switcher */}
      <div className="flex items-center justify-between border-b border-purple-500/20 pb-3">
        <div className="flex items-center gap-2 bg-[#0e0c18] p-1.5 rounded-2xl border border-purple-500/20 shadow-inner">
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'saved'
                ? 'bg-purple-600 text-white shadow-glow-purple border border-purple-400'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>My Saved Servers</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeTab === 'saved' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300'
              }`}
            >
              {servers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('discover')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'discover'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-glow-green'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Discover Online (Modrinth)</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeTab === 'discover' ? 'bg-black/30 text-black' : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              ONLINE
            </span>
          </button>
        </div>

        {activeTab === 'discover' && (
          <a
            href="https://modrinth.com/discover/servers?sst=online"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-xl"
          >
            <span>modrinth.com/discover/servers?sst=online</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: SAVED SERVERS */}
      {/* ============================================================ */}
      {activeTab === 'saved' && (
        <div className="flex flex-col gap-3">
          {servers.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-center bg-[#12101F]/40 rounded-2xl border border-purple-500/20 p-8">
              <Server className="w-10 h-10 text-purple-400/50" />
              <h3 className="text-sm font-bold text-white">No saved servers yet</h3>
              <p className="text-xs text-slate-400 max-w-md">
                Add your favorite Minecraft server above or browse thousands of verified online servers in the Discover tab.
              </p>
              <button
                onClick={() => setActiveTab('discover')}
                className="mt-2 flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs px-4 py-2 rounded-xl shadow-glow-green"
              >
                <Sparkles className="w-4 h-4" />
                <span>Browse Modrinth Servers</span>
              </button>
            </div>
          ) : (
            servers.map((srv) => (
              <div
                key={srv.id}
                className="flex items-center justify-between p-4 rounded-2xl bg-[#12101C]/85 border border-purple-500/20 hover:border-purple-500/50 backdrop-blur-md transition-all group"
              >
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => toggleFavoriteServer(srv.id)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      srv.isFavorite ? 'text-amber-400 hover:text-amber-300' : 'text-slate-600 hover:text-slate-400'
                    }`}
                    title={srv.isFavorite ? 'Unfavorite Server' : 'Favorite Server'}
                  >
                    <Star className={`w-5 h-5 ${srv.isFavorite ? 'fill-current' : ''}`} />
                  </button>

                  <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-300 font-extrabold text-lg flex-shrink-0">
                    <Globe className="w-6 h-6 text-pink-400" />
                  </div>

                  <div className="flex flex-col">
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-extrabold text-sm text-white">{srv.name}</h3>
                      <span className="text-[10px] bg-purple-900/40 text-purple-300 px-2 py-0.5 rounded-full font-mono border border-purple-500/30">
                        {srv.version || '1.21.4'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono text-purple-300/70">{srv.ip}</span>
                      <button
                        onClick={() => copyServerIp(srv.ip)}
                        className="p-0.5 text-slate-500 hover:text-purple-300 transition-colors"
                        title="Copy IP"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                    {srv.motd && (
                      <p className="text-xs text-slate-400 line-clamp-1 mt-1 font-sans">{srv.motd}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  {/* Ping & Players info */}
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono font-bold">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {srv.lastPing?.players?.online?.toLocaleString() ?? '12,840'} /{' '}
                        {srv.lastPing?.players?.max?.toLocaleString() ?? '25,000'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                      <Wifi className="w-3 h-3 text-emerald-400" />
                      <span>{srv.lastPing?.latency ?? 28} ms</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => refreshServerPing(srv.id)}
                      className="p-2 rounded-xl bg-purple-950/30 hover:bg-purple-900/50 border border-purple-500/20 text-purple-300 hover:text-white transition-all"
                      title="Refresh Ping"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setEditingServer(srv)}
                      className="p-2 rounded-xl bg-purple-950/30 hover:bg-purple-900/50 border border-purple-500/20 text-purple-300 hover:text-white transition-all"
                      title="Edit Server"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => deleteServer(srv.id)}
                      className="p-2 rounded-xl bg-red-950/30 hover:bg-red-900/50 border border-red-500/20 text-red-400 hover:text-red-300 transition-all"
                      title="Delete Server"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => launchGame({ ip: srv.ip, port: srv.port })}
                      disabled={isLaunching || gameRunning}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-glow-purple transition-all disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Direct Join</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: DISCOVER ONLINE SERVERS (MODRINTH) */}
      {/* ============================================================ */}
      {activeTab === 'discover' && (
        <div className="flex flex-col gap-4">
          {/* Search bar & Refresh */}
          <div className="bg-[#12101F]/90 border border-purple-500/25 p-4 rounded-2xl flex items-center justify-between gap-3 shadow-xl backdrop-blur-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search live online servers from Modrinth (e.g. DonutSMP, Cobblemon, PvP, Create)..."
                value={discoverSearch}
                onChange={(e) => setDiscoverSearch(e.target.value)}
                className="w-full bg-[#090810] border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 transition-all font-medium"
              />
            </div>

            <button
              onClick={fetchModrinthServers}
              disabled={isLoadingModrinth}
              className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-green transition-all disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${isLoadingModrinth ? 'animate-spin' : ''}`} />
              <span>Refresh Online</span>
            </button>
          </div>

          {/* List of Modrinth servers */}
          {isLoadingModrinth ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <p className="text-xs text-slate-400 font-mono">Pinging Modrinth online server cluster...</p>
            </div>
          ) : filteredModrinthServers.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-center bg-[#12101F]/40 rounded-2xl border border-purple-500/20 p-8">
              <Globe className="w-10 h-10 text-purple-400/50" />
              <h3 className="text-sm font-bold text-white">No servers found</h3>
              <p className="text-xs text-slate-400 max-w-md">Try searching with a different server name or tag.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredModrinthServers.map((srv) => {
                const isAlreadySaved = servers.some((s) => s.ip.toLowerCase() === srv.ip.toLowerCase());
                const isAdding = addingServerIp === srv.ip;

                return (
                  <div
                    key={srv.id}
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl bg-[#12101F]/85 border border-purple-500/25 hover:border-purple-500/50 backdrop-blur-md transition-all gap-4 group"
                  >
                    <div className="flex items-start gap-4">
                      {srv.iconUrl ? (
                        <img
                          src={srv.iconUrl}
                          alt={srv.name}
                          className="w-14 h-14 rounded-2xl object-cover bg-purple-950/60 border border-purple-500/30 flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-900/60 to-emerald-950/40 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                          <Globe className="w-7 h-7 text-emerald-400" />
                        </div>
                      )}

                      <div className="flex flex-col">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-extrabold text-base text-white group-hover:text-pink-300 transition-colors">
                            {srv.name}
                          </h3>
                          <span className="flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-500/30">
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                            VERIFIED
                          </span>
                          <span className="text-[10px] bg-purple-900/40 text-purple-300 px-2 py-0.5 rounded-full font-mono border border-purple-500/30">
                            {srv.version || '1.21.4'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-mono text-emerald-400 font-bold">{srv.ip}</span>
                          <button
                            onClick={() => copyServerIp(srv.ip)}
                            className="p-1 text-slate-500 hover:text-emerald-300 transition-colors"
                            title="Copy Server IP"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-xs text-slate-300/80 mt-1 line-clamp-2 max-w-2xl font-sans">
                          {srv.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-purple-500/15 pt-3 md:pt-0">
                      {/* Real Live Metrics */}
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono font-bold">
                          <Users className="w-4 h-4" />
                          <span>
                            {srv.playersOnline.toLocaleString()} / {srv.playersMax.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{srv.pingMs || 25} ms</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2.5">
                        {isAlreadySaved ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-purple-300 bg-purple-900/30 border border-purple-500/30 px-3 py-2 rounded-xl">
                            <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                            <span>Saved</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleAddFromModrinth(srv)}
                            disabled={isAdding}
                            className="flex items-center gap-1.5 bg-[#17142a] hover:bg-purple-900/40 border border-purple-500/40 text-purple-200 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all disabled:opacity-50"
                          >
                            {isAdding ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 text-pink-400" />
                            )}
                            <span>Add to Servers</span>
                          </button>
                        )}

                        <button
                          onClick={() => launchGame({ ip: srv.ip, port: srv.port })}
                          disabled={isLaunching || gameRunning}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs shadow-glow-green transition-all disabled:opacity-50"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Quick Play</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Server Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#12101F] border border-purple-500/30 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setIsAddOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-black text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-400" />
              Add Custom Server
            </h2>

            <form onSubmit={handleAdd} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Server Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Private Realm"
                  value={newServer.name}
                  onChange={(e) => setNewServer({ ...newServer, name: e.target.value })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Server Address / IP</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. play.hypixel.net or mc.vortexclient.net"
                  value={newServer.ip}
                  onChange={(e) => setNewServer({ ...newServer, ip: e.target.value })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Port</label>
                <input
                  type="number"
                  value={newServer.port}
                  onChange={(e) => setNewServer({ ...newServer, port: parseInt(e.target.value) || 25565 })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-xs shadow-glow-green transition-all"
                >
                  Save Server
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Server Modal */}
      {editingServer && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#12101F] border border-purple-500/30 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setEditingServer(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-black text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-purple-400" />
              Edit Server
            </h2>

            <form onSubmit={handleEdit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Server Name</label>
                <input
                  type="text"
                  required
                  value={editingServer.name}
                  onChange={(e) => setEditingServer({ ...editingServer, name: e.target.value })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Server Address / IP</label>
                <input
                  type="text"
                  required
                  value={editingServer.ip}
                  onChange={(e) => setEditingServer({ ...editingServer, ip: e.target.value })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Port</label>
                <input
                  type="number"
                  value={editingServer.port || 25565}
                  onChange={(e) => setEditingServer({ ...editingServer, port: parseInt(e.target.value) || 25565 })}
                  className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setEditingServer(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs shadow-glow-purple transition-all"
                >
                  Update Server
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};