import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Profile } from '../types/launcher';
import { Layers, Plus, Copy, Trash2, Folder, Check, Play, Edit3, X } from 'lucide-react';

export const VersionsPage: React.FC = () => {
  const {
    profiles,
    selectedProfile,
    setSelectedProfile,
    createProfile,
    updateProfile,
    deleteProfile,
    duplicateProfile,
    openProfileFolder,
    launchGame,
    isLaunching,
    gameRunning,
  } = useLauncherStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Partial<Profile> | null>(null);

  const handleOpenCreate = () => {
    setEditingProfile({
      name: 'Custom Fabric 1.21.4',
      version: '1.21.4',
      loader: 'fabric',
      ram: 4,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile?.name) return;

    if (editingProfile.id) {
      await updateProfile(editingProfile as Profile);
    } else {
      await createProfile(editingProfile);
    }
    setIsModalOpen(false);
    setEditingProfile(null);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-pink-400" />
            VERSIONS & PROFILES MANAGER
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure custom Minecraft installations, game versions, mod loaders, and dedicated RAM allocations.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-purple transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Profile</span>
        </button>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {profiles.map((p) => {
          const isSelected = selectedProfile?.id === p.id;

          return (
            <div
              key={p.id}
              onClick={() => setSelectedProfile(p)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                isSelected
                  ? 'bg-[#161226]/90 border-purple-500 shadow-glow-purple'
                  : 'bg-[#12101C]/80 border-purple-500/20 hover:border-purple-500/50 hover:bg-[#161324]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                    p.loader === 'fabric'
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                      : p.loader === 'forge'
                      ? 'bg-orange-600/20 text-orange-300 border border-orange-500/40'
                      : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                  }`}>
                    {p.loader.slice(0, 3).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-sm text-white">{p.name}</h3>
                      {isSelected && (
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono border border-emerald-500/40 font-bold">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-purple-300/70 font-mono">
                      MC {p.version} • {p.ram} GB RAM • Last played {p.lastPlayed || 'Recently'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => openProfileFolder(p.gameDir)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                    title="Open Game Directory"
                  >
                    <Folder className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => duplicateProfile(p.id)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                    title="Duplicate Profile"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  {profiles.length > 1 && (
                    <button
                      onClick={() => deleteProfile(p.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-white/10 transition-colors"
                      title="Delete Profile"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Quick Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-purple-500/15" onClick={(e) => e.stopPropagation()}>
                <span className="text-[11px] text-slate-400 font-mono truncate max-w-xs">
                  {p.gameDir || 'Default Directory (~/.vortex-client/game)'}
                </span>

                <button
                  onClick={() => {
                    setSelectedProfile(p);
                    launchGame();
                  }}
                  disabled={isLaunching || gameRunning}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs shadow-glow-green transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play This</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create/Edit Profile Modal */}
      {isModalOpen && editingProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
              <h3 className="font-extrabold text-sm text-white uppercase">
                {editingProfile.id ? 'Edit Profile' : 'Create Minecraft Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Profile Name</label>
                <input
                  type="text"
                  value={editingProfile.name || ''}
                  onChange={(e) => setEditingProfile({ ...editingProfile, name: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Game Version</label>
                  <select
                    value={editingProfile.version || '1.21.4'}
                    onChange={(e) => setEditingProfile({ ...editingProfile, version: e.target.value })}
                    className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  >
                    <option value="1.21.4">1.21.4 (Latest)</option>
                    <option value="1.21.1">1.21.1</option>
                    <option value="1.20.4">1.20.4</option>
                    <option value="1.19.4">1.19.4</option>
                    <option value="1.8.9">1.8.9 (PvP Legacy)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Mod Loader</label>
                  <select
                    value={editingProfile.loader || 'fabric'}
                    onChange={(e) => setEditingProfile({ ...editingProfile, loader: e.target.value as any })}
                    className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500"
                  >
                    <option value="fabric">Fabric (Fastest)</option>
                    <option value="vanilla">Vanilla</option>
                    <option value="forge">Forge</option>
                    <option value="neoforge">NeoForge</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  RAM Allocation: <span className="text-pink-400 font-mono">{editingProfile.ram || 4} GB</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="16"
                  step="1"
                  value={editingProfile.ram || 4}
                  onChange={(e) => setEditingProfile({ ...editingProfile, ram: parseInt(e.target.value, 10) })}
                  className="w-full accent-pink-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-purple-500/20">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs rounded-xl shadow-glow-purple"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
