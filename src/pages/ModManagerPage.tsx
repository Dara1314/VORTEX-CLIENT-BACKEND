import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { ModrinthMod } from '../types/launcher';
import { VortexModPanel } from '../components/VortexModPanel';
import {
  Box,
  Plus,
  Folder,
  Trash2,
  Search,
  CheckCircle,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Download,
  ExternalLink,
  Sparkles,
  RefreshCw,
  SlidersHorizontal,
  Layers,
  Zap,
  Check,
  Loader2,
  Heart,
  Globe,
  Archive,
  ShieldAlert,
  Upload,
} from 'lucide-react';

export const ModManagerPage: React.FC = () => {
  const {
    mods,
    toggleMod,
    importMod,
    deleteMod,
    openModsFolder,
    modrinthMods,
    isSearchingModrinth,
    installingModId,
    searchModrinth,
    installModrinthMod,
    selectedProfile,
    profiles,
    setSelectedProfile,
    backupProfileMods,
    exportModpack,
    importModpack,
  } = useLauncherStore();

  // Navigation mode: 'discover' (Modrinth), 'installed', or 'vortex-f1' (VORTEX F1 In-Game Mod)
  const [activeView, setActiveView] = useState<'discover' | 'installed' | 'vortex-f1'>('discover');

  // Filters for Installed Mods
  const [installedSearch, setInstalledSearch] = useState('');
  const [installedCategory, setInstalledCategory] = useState<string>('All');
  const installedCategories = ['All', 'Optimization', 'Visuals', 'HUD & UI', 'Utility'];

  // Filters for Modrinth Discover
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLoader, setSelectedLoader] = useState('fabric');
  const [selectedVersion, setSelectedVersion] = useState('1.21.4');
  const [selectedSort, setSelectedSort] = useState('downloads');
  const [selectedModrinthCategory, setSelectedModrinthCategory] = useState('All');

  const modrinthCategories = [
    { label: 'All', value: 'All' },
    { label: 'Optimization', value: 'optimization' },
    { label: 'Visuals & Shaders', value: 'visuals' },
    { label: 'Utility', value: 'utility' },
    { label: 'Adventure', value: 'adventure' },
    { label: 'Technology', value: 'technology' },
    { label: 'Magic', value: 'magic' },
    { label: 'Storage', value: 'storage' },
  ];

  const loaders = [
    { label: 'Fabric (Recommended)', value: 'fabric' },
    { label: 'All Loaders', value: 'all' },
    { label: 'Forge', value: 'forge' },
    { label: 'NeoForge', value: 'neoforge' },
    { label: 'Quilt', value: 'quilt' },
  ];

  const versions = [
    { label: 'Minecraft 1.21.4', value: '1.21.4' },
    { label: 'Minecraft 1.21.1', value: '1.21.1' },
    { label: 'Minecraft 1.20.4', value: '1.20.4' },
    { label: 'Minecraft 1.20.1', value: '1.20.1' },
    { label: 'Minecraft 1.19.4', value: '1.19.4' },
    { label: 'All Versions', value: 'all' },
  ];

  const sortOptions = [
    { label: 'Most Downloads', value: 'downloads' },
    { label: 'Relevance', value: 'relevance' },
    { label: 'Most Followed', value: 'follows' },
    { label: 'Recently Updated', value: 'updated' },
    { label: 'Newest', value: 'newest' },
  ];

  // Trigger search when discover filters change
  useEffect(() => {
    if (activeView === 'discover') {
      executeModrinthSearch();
    }
  }, [selectedLoader, selectedVersion, selectedSort, selectedModrinthCategory, activeView]);

  const executeModrinthSearch = () => {
    searchModrinth({
      query: searchQuery.trim(),
      loader: selectedLoader,
      version: selectedVersion,
      category: selectedModrinthCategory === 'All' ? undefined : selectedModrinthCategory,
      index: selectedSort,
    });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeModrinthSearch();
    }
  };

  const formatDownloads = (num: number) => {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  // Filter local installed mods
  const filteredInstalledMods = mods.filter((mod) => {
    const matchesSearch =
      mod.name.toLowerCase().includes(installedSearch.toLowerCase()) ||
      mod.filename.toLowerCase().includes(installedSearch.toLowerCase());
    const matchesCategory = installedCategory === 'All' || mod.category === installedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-5 select-none animate-fade-in text-slate-100">
      {/* Top Header & Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-purple-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Box className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                MOD MANAGER
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-mono normal-case tracking-normal font-bold flex items-center gap-1">
                  <Globe className="w-3 h-3 text-emerald-400" />
                  Modrinth Integrated
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Browse, install and manage Minecraft mods directly from Modrinth into your VORTEX CLIENT.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons & Folder Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Active Profile Pill */}
          <div className="flex items-center gap-2 bg-[#0d0b17] border border-purple-500/30 px-3 py-1.5 rounded-xl">
            <span className="text-[11px] font-bold text-slate-400">Profile:</span>
            <select
              value={selectedProfile?.id || ''}
              onChange={(e) => {
                const found = profiles.find(p => p.id === e.target.value);
                if (found) setSelectedProfile(found);
              }}
              className="bg-transparent text-pink-400 font-extrabold text-xs focus:outline-none cursor-pointer"
            >
              {profiles.map(p => (
                <option key={p.id} value={p.id} className="bg-[#12101F] text-white">
                  {p.name} ({p.loader.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => backupProfileMods()}
            className="flex items-center gap-1.5 bg-[#161329] hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs px-3 py-2 rounded-xl transition-all shadow-sm"
            title="Backup active profile mods"
          >
            <Archive className="w-4 h-4 text-purple-400" />
            <span>Backup</span>
          </button>

          <button
            onClick={() => openModsFolder()}
            className="flex items-center gap-1.5 bg-[#161329] hover:bg-purple-900/40 border border-purple-500/30 text-purple-200 hover:text-white font-bold text-xs px-3 py-2 rounded-xl transition-all shadow-sm"
            title="Open real local mods folder on disk"
          >
            <Folder className="w-4 h-4 text-purple-400" />
            <span>Mods Folder</span>
          </button>

          <button
            onClick={() => importMod()}
            className="flex items-center gap-1.5 bg-[#1c1833] hover:bg-purple-800/40 border border-purple-500/40 text-purple-200 hover:text-white font-bold text-xs px-3 py-2 rounded-xl transition-all"
            title="Import custom local .jar file"
          >
            <Plus className="w-4 h-4 text-pink-400" />
            <span>Import .jar</span>
          </button>
        </div>
      </div>

      {/* Primary Sub-Nav Switcher */}
      <div className="flex items-center justify-between border-b border-purple-500/20 pb-3">
        <div className="flex items-center gap-2 bg-[#0e0c18] p-1.5 rounded-2xl border border-purple-500/20 shadow-inner">
          <button
            onClick={() => setActiveView('discover')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeView === 'discover'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-glow-green'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Discover Mods (Modrinth)</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              activeView === 'discover' ? 'bg-black/30 text-black' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              ONLINE
            </span>
          </button>

          <button
            onClick={() => setActiveView('installed')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeView === 'installed'
                ? 'bg-purple-600 text-white shadow-glow-purple border border-purple-400'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Installed Mods</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              activeView === 'installed' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300'
            }`}>
              {mods.length}
            </span>
          </button>

          <button
            onClick={() => setActiveView('vortex-f1')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeView === 'vortex-f1'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-[0_0_14px_rgba(239,68,68,0.45)] border border-red-400'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>VORTEX F1 Mod</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              activeView === 'vortex-f1' ? 'bg-black/30 text-white' : 'bg-red-500/20 text-red-300'
            }`}>
              F1 MENU
            </span>
          </button>
        </div>

        {activeView === 'discover' && (
          <a
            href="https://modrinth.com/discover/mods"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-xl"
          >
            <span>modrinth.com/discover/mods</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* ============================================================ */}
      {/* VIEW 0: VORTEX F1 IN-GAME MOD MENU MANAGER & DEBUG           */}
      {/* ============================================================ */}
      {activeView === 'vortex-f1' && <VortexModPanel />}

      {/* ============================================================ */}
      {/* VIEW 1: MODRINTH DISCOVER & 1-CLICK INSTALL */}
      {/* ============================================================ */}
      {activeView === 'discover' && (
        <div className="flex flex-col gap-4">
          {/* Search Bar & Multi-Filter Bar */}
          <div className="bg-[#12101F]/90 border border-purple-500/25 p-4 rounded-2xl flex flex-col gap-3.5 shadow-xl backdrop-blur-md">
            {/* Search Input Row */}
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search thousands of mods on Modrinth (e.g. Sodium, Iris, Lithium, Voice Chat, AppleSkin)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="w-full bg-[#090810] border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/50 transition-all font-medium"
                />
              </div>

              <button
                onClick={executeModrinthSearch}
                disabled={isSearchingModrinth}
                className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-glow-green transition-all disabled:opacity-50"
              >
                {isSearchingModrinth ? (
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                ) : (
                  <Search className="w-4 h-4 text-black stroke-[3]" />
                )}
                <span>Search</span>
              </button>

              <button
                onClick={executeModrinthSearch}
                className="p-2.5 bg-[#1a172e] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 rounded-xl transition-all"
                title="Refresh Results"
              >
                <RefreshCw className={`w-4 h-4 ${isSearchingModrinth ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Filter Dropdowns: Loader, Version, Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-purple-500/15">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Loader Dropdown */}
                <div className="flex items-center gap-1.5 bg-[#0a0812] px-2.5 py-1.5 rounded-xl border border-purple-500/25">
                  <span className="text-[11px] font-bold text-slate-400">Loader:</span>
                  <select
                    value={selectedLoader}
                    onChange={(e) => setSelectedLoader(e.target.value)}
                    className="bg-transparent text-emerald-400 font-bold text-xs focus:outline-none cursor-pointer"
                  >
                    {loaders.map((l) => (
                      <option key={l.value} value={l.value} className="bg-[#12101F] text-white">
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Minecraft Version Dropdown */}
                <div className="flex items-center gap-1.5 bg-[#0a0812] px-2.5 py-1.5 rounded-xl border border-purple-500/25">
                  <span className="text-[11px] font-bold text-slate-400">Version:</span>
                  <select
                    value={selectedVersion}
                    onChange={(e) => setSelectedVersion(e.target.value)}
                    className="bg-transparent text-purple-300 font-bold text-xs focus:outline-none cursor-pointer"
                  >
                    {versions.map((v) => (
                      <option key={v.value} value={v.value} className="bg-[#12101F] text-white">
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sort Order Dropdown */}
                <div className="flex items-center gap-1.5 bg-[#0a0812] px-2.5 py-1.5 rounded-xl border border-purple-500/25">
                  <span className="text-[11px] font-bold text-slate-400">Sort:</span>
                  <select
                    value={selectedSort}
                    onChange={(e) => setSelectedSort(e.target.value)}
                    className="bg-transparent text-pink-400 font-bold text-xs focus:outline-none cursor-pointer"
                  >
                    {sortOptions.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#12101F] text-white">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {modrinthCategories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedModrinthCategory(cat.value)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                      selectedModrinthCategory === cat.value
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mod Cards Grid */}
          {isSearchingModrinth ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 bg-[#12101F]/40 border border-purple-500/15 rounded-2xl">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <p className="text-xs text-slate-400 font-bold tracking-wide">
                Searching Modrinth catalog...
              </p>
            </div>
          ) : modrinthMods.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 bg-[#12101F]/40 border border-purple-500/15 rounded-2xl text-center p-6">
              <Box className="w-10 h-10 text-slate-600 mb-2" />
              <h3 className="text-sm font-bold text-slate-300">No Mods Found</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Try searching with a broader keyword, changing the Minecraft version or setting the loader to "All".
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedModrinthCategory('All');
                  setSelectedLoader('fabric');
                  setSelectedVersion('1.21.4');
                }}
                className="mt-3 px-4 py-2 bg-purple-600/30 hover:bg-purple-600 text-purple-300 hover:text-white text-xs font-bold rounded-xl transition-all border border-purple-500/40"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {modrinthMods.map((mod: ModrinthMod) => {
                const isInstalling = installingModId === mod.id;
                const isInstalled = !!mod.isInstalled;

                return (
                  <div
                    key={mod.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 relative overflow-hidden group ${
                      isInstalled
                        ? 'bg-gradient-to-b from-[#131922] to-[#0e1219] border-emerald-500/40 shadow-lg shadow-emerald-500/5'
                        : 'bg-[#131021]/80 hover:bg-[#18142a]/95 border-purple-500/25 hover:border-purple-500/50 shadow-md'
                    }`}
                  >
                    {/* Top Row: Icon, Title, Author & Downloads */}
                    <div className="flex items-start gap-3.5">
                      {mod.iconUrl ? (
                        <img
                          src={mod.iconUrl}
                          alt={mod.title}
                          className="w-12 h-12 rounded-xl object-contain bg-[#08070d] p-1 border border-purple-500/20 shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-purple-900/30 border border-purple-500/30 flex items-center justify-center shrink-0 text-purple-400">
                          <Box className="w-6 h-6" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="font-extrabold text-xs text-white truncate group-hover:text-emerald-300 transition-colors">
                            {mod.title}
                          </h4>
                        </div>

                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                          by <span className="text-purple-300 font-medium">{mod.author}</span>
                        </p>

                        <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400 font-mono">
                          <span className="flex items-center gap-1 text-emerald-400 font-bold">
                            <Download className="w-3 h-3" />
                            {formatDownloads(mod.downloads)}
                          </span>
                          <span className="flex items-center gap-1 text-pink-400">
                            <Heart className="w-3 h-3" />
                            {formatDownloads(mod.follows)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed font-normal">
                      {mod.description || 'No description provided.'}
                    </p>

                    {/* Tags / Categories */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mod.categories.slice(0, 3).map((c) => (
                        <span
                          key={c}
                          className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-[#0a0814] text-purple-300/80 border border-purple-500/20"
                        >
                          {c}
                        </span>
                      ))}
                    </div>

                    {/* Bottom Action Row: Install or Installed status */}
                    <div className="pt-2 border-t border-purple-500/15 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {mod.versions?.[0] ? `v${mod.versions[0]}` : 'Latest Release'}
                      </span>

                      {isInstalled ? (
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold px-3 py-1.5 rounded-xl">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Installed</span>
                          </span>

                          {mod.installedFilename && (
                            <button
                              onClick={() => deleteMod(mod.installedFilename!)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition-all"
                              title="Uninstall mod file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => installModrinthMod(mod, selectedLoader, selectedVersion)}
                          disabled={isInstalling}
                          className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-[11px] px-3.5 py-1.5 rounded-xl shadow-glow-green transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                        >
                          {isInstalling ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                              <span>Installing...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5 text-black stroke-[2.5]" />
                              <span>Install Mod</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 2: INSTALLED MODS (.JAR LOCAL FILE MANAGEMENT) */}
      {/* ============================================================ */}
      {activeView === 'installed' && (
        <div className="flex flex-col gap-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#12101C]/80 border border-purple-500/20 p-3.5 rounded-2xl">
            <div className="relative flex-1 w-full max-w-sm">
              <Search className="w-4 h-4 text-purple-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search local installed mods..."
                value={installedSearch}
                onChange={(e) => setInstalledSearch(e.target.value)}
                className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {installedCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setInstalledCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    installedCategory === cat
                      ? 'bg-purple-600 text-white border border-purple-400 shadow-glow-purple'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Local Mods List */}
          {filteredInstalledMods.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#12101F]/40 border border-purple-500/15 rounded-2xl text-center p-6">
              <Box className="w-10 h-10 text-slate-600 mb-1" />
              <h3 className="text-sm font-bold text-slate-300">No Installed Mods Matching Filter</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Switch to the "Discover Mods" tab above to install high-performance optimization mods with one click.
              </p>
              <button
                onClick={() => setActiveView('discover')}
                className="mt-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs rounded-xl shadow-glow-green transition-all"
              >
                Browse Modrinth Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredInstalledMods.map((mod) => (
                <div
                  key={mod.filename}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                    mod.isEnabled
                      ? 'bg-[#151224]/85 border-purple-500/30 shadow-sm'
                      : 'bg-[#100e1a]/60 border-purple-500/10 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {mod.iconUrl ? (
                      <img
                        src={mod.iconUrl}
                        alt={mod.name}
                        className="w-11 h-11 rounded-xl object-contain bg-[#08070d] p-1 border border-purple-500/20 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          mod.isCore
                            ? 'bg-gradient-to-tr from-purple-600 to-pink-500 text-white shadow-glow-purple'
                            : mod.isEnabled
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {mod.isCore ? <ShieldCheck className="w-5 h-5" /> : <Box className="w-5 h-5" />}
                      </div>
                    )}

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-xs text-white truncate">{mod.name}</h4>
                        {mod.isCore && (
                          <span className="text-[9px] bg-pink-500/20 text-pink-300 px-1.5 py-0.5 rounded-full font-mono border border-pink-500/40 font-bold shrink-0">
                            CORE
                          </span>
                        )}
                        {mod.modrinthId && (
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-mono border border-emerald-500/30 font-bold shrink-0">
                            MODRINTH
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-purple-300/70 font-mono truncate mt-0.5">
                        {mod.filename} • {mod.sizeMb} MB • {mod.category}
                      </span>
                    </div>
                  </div>

                  {/* Toggle & Delete */}
                  <div className="flex items-center gap-3 shrink-0">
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
                        className="text-slate-500 hover:text-rose-400 p-2 rounded-xl hover:bg-rose-500/10 transition-colors border border-transparent hover:border-rose-500/30"
                        title="Delete mod file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
