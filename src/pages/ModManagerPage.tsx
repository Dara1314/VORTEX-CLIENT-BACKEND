import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Box, Plus, Folder, Trash2, Search, CheckCircle, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react';

export const ModManagerPage: React.FC = () => {
  const { mods, toggleMod, importMod, deleteMod, openModsFolder } = useLauncherStore();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Optimization', 'Visuals', 'HUD & UI', 'Utility'];

  const filteredMods = mods.filter((mod) => {
    const matchesSearch = mod.name.toLowerCase().includes(search.toLowerCase()) || mod.filename.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || mod.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
            <Box className="w-5 h-5 text-emerald-400" />
            MOD MANAGER
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your local mods directory. Toggle .jar files, import new optimization mods, or open folder.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openModsFolder}
            className="flex items-center gap-2 bg-[#18152b] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all"
          >
            <Folder className="w-4 h-4" />
            <span>Open Mods Folder</span>
          </button>

          <button
            onClick={importMod}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-green transition-all"
          >
            <Plus className="w-4 h-4 text-black stroke-[3]" />
            <span>Add Mod (.jar)</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex items-center justify-between gap-4 bg-[#12101C]/80 border border-purple-500/20 p-3 rounded-2xl">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search installed mods..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white border border-purple-400 shadow-glow-purple'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Mods List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredMods.map((mod) => (
          <div
            key={mod.filename}
            className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
              mod.isEnabled
                ? 'bg-[#151224]/85 border-purple-500/30 shadow-sm'
                : 'bg-[#100e1a]/60 border-purple-500/10 opacity-70'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                mod.isCore
                  ? 'bg-gradient-to-tr from-purple-600 to-pink-500 text-white shadow-glow-purple'
                  : mod.isEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-500'
              }`}>
                {mod.isCore ? <ShieldCheck className="w-5 h-5" /> : <Box className="w-5 h-5" />}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-xs text-white">{mod.name}</h4>
                  {mod.isCore && (
                    <span className="text-[9px] bg-pink-500/20 text-pink-300 px-1.5 py-0.5 rounded-full font-mono border border-pink-500/40 font-bold">
                      CORE
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-purple-300/70 font-mono">
                  {mod.filename} • {mod.sizeMb} MB • {mod.category}
                </span>
              </div>
            </div>

            {/* Toggle & Delete */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => !mod.isCore && toggleMod(mod.filename)}
                disabled={mod.isCore}
                className={`flex items-center gap-1.5 text-xs font-bold transition-all ${
                  mod.isEnabled ? 'text-emerald-400' : 'text-slate-500'
                } ${mod.isCore ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:scale-105'}`}
                title={mod.isCore ? 'Core mod is always enabled' : 'Toggle Enable / Disable'}
              >
                {mod.isEnabled ? (
                  <ToggleRight className="w-7 h-7 text-emerald-400 fill-emerald-400/20" />
                ) : (
                  <ToggleLeft className="w-7 h-7 text-slate-500" />
                )}
                <span>{mod.isEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>

              {!mod.isCore && (
                <button
                  onClick={() => deleteMod(mod.filename)}
                  className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors"
                  title="Delete mod file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
