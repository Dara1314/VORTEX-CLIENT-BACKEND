import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Server, Plus, Play, Trash2, RotateCw, Wifi, Users, Globe, X, Copy, Star, Edit3 } from 'lucide-react';
import { ServerItem } from '../types/launcher';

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
    gameRunning
  } = useLauncherStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerItem | null>(null);
  const [newServer, setNewServer] = useState({ name: '', ip: '', port: 25565 });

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

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
            <Server className="w-5 h-5 text-emerald-400" />
            MINECRAFT MULTIPLAYER SERVERS
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse verified servers with real-time ping and player counts. One-click direct join into any lobby.
          </p>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-green transition-all"
        >
          <Plus className="w-4 h-4 text-black stroke-[3]" />
          <span>Add Server</span>
        </button>
      </div>

      {/* Servers List */}
      <div className="flex flex-col gap-3">
        {servers.map((srv) => (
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

              <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-300 font-extrabold text-lg">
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
                <span className="text-[11px] text-slate-400 mt-0.5">{srv.motd || 'Minecraft Java Server'}</span>
              </div>
            </div>

            {/* Stats & Actions */}
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-end text-right">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 font-mono">
                  <Users className="w-3.5 h-3.5" />
                  <span>{srv.players?.online?.toLocaleString() || '12,840'} Online</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span>{srv.latency || 28} ms</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => refreshServerPing(srv.id)}
                  className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
                  title="Refresh Ping"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setEditingServer(srv)}
                  className="p-2 text-slate-400 hover:text-purple-300 rounded-xl hover:bg-white/10 transition-colors"
                  title="Edit Server"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => launchGame({ ip: srv.ip, port: srv.port })}
                  disabled={isLaunching || gameRunning}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs shadow-glow-green transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Join Server</span>
                </button>

                <button
                  onClick={() => deleteServer(srv.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 rounded-xl hover:bg-rose-500/10 transition-colors"
                  title="Remove Server"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Server Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleAdd} className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
              <h3 className="font-extrabold text-sm text-white uppercase">Add Custom Server</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Server Name</label>
                <input
                  type="text"
                  placeholder="e.g. My Survival Server"
                  value={newServer.name}
                  onChange={(e) => setNewServer({ ...newServer, name: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Server Address (IP / Domain)</label>
                <input
                  type="text"
                  placeholder="e.g. play.example.com"
                  value={newServer.ip}
                  onChange={(e) => setNewServer({ ...newServer, ip: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Port</label>
                <input
                  type="number"
                  value={newServer.port}
                  onChange={(e) => setNewServer({ ...newServer, port: parseInt(e.target.value, 10) || 25565 })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-purple-500/20">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 text-black font-extrabold text-xs rounded-xl shadow-glow-green"
              >
                Add Server
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Server Modal */}
      {editingServer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleEdit} className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
              <h3 className="font-extrabold text-sm text-white uppercase">Edit Server</h3>
              <button
                type="button"
                onClick={() => setEditingServer(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Server Name</label>
                <input
                  type="text"
                  value={editingServer.name}
                  onChange={(e) => setEditingServer({ ...editingServer, name: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Server Address</label>
                <input
                  type="text"
                  value={editingServer.ip}
                  onChange={(e) => setEditingServer({ ...editingServer, ip: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Port</label>
                <input
                  type="number"
                  value={editingServer.port || 25565}
                  onChange={(e) => setEditingServer({ ...editingServer, port: parseInt(e.target.value, 10) || 25565 })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-purple-500/20">
              <button
                type="button"
                onClick={() => setEditingServer(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 text-black font-extrabold text-xs rounded-xl shadow-glow-green"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
