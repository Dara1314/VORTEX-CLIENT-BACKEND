import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { ModrinthContentItem, InstalledContentFile } from '../types/launcher';
import {
  Search,
  Plus,
  Folder,
  Trash2,
  CheckCircle,
  ToggleLeft,
  ToggleRight,
  Download,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Layers,
  Check,
  Loader2,
  Heart,
  Globe,
  LucideIcon,
  HardDrive,
  FileArchive,
} from 'lucide-react';

export interface CategoryOption {
  label: string;
  value: string;
}

export interface ModrinthContentPageProps {
  projectType: 'resourcepack' | 'shader' | 'modpack' | 'plugin' | 'datapack';
  title: string;
  subtitle: string;
  officialUrl: string;
  icon: LucideIcon;
  badgeText: string;
  categoryOptions: CategoryOption[];
  resolutionOptions?: CategoryOption[];
  loaderOptions?: CategoryOption[];
  defaultLoader?: string;
}

export const ModrinthContentPage: React.FC<ModrinthContentPageProps> = ({
  projectType,
  title,
  subtitle,
  officialUrl,
  icon: MainIcon,
  badgeText,
  categoryOptions,
  resolutionOptions,
  loaderOptions,
  defaultLoader = 'all',
}) => {
  const { addToast } = useLauncherStore();

  const [activeView, setActiveView] = useState<'discover' | 'installed'>('discover');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVersion, setSelectedVersion] = useState('1.21.4');
  const [selectedSort, setSelectedSort] = useState('downloads');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedResolution, setSelectedResolution] = useState('all');
  const [selectedLoader, setSelectedLoader] = useState(defaultLoader);

  // Discover state
  const [items, setItems] = useState<ModrinthContentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [installingId, setInstallingId] = useState<string | null>(null);

  // Installed state
  const [installedItems, setInstalledItems] = useState<InstalledContentFile[]>([]);
  const [isLoadingInstalled, setIsLoadingInstalled] = useState(false);
  const [installedFilter, setInstalledFilter] = useState('');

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

  // Load Installed items
  const loadInstalled = async () => {
    setIsLoadingInstalled(true);
    try {
      const api = getAPI();
      const list = await api.content.getInstalled(projectType);
      setInstalledItems(list || []);
    } catch (e: any) {
      console.warn(`[Installed ${projectType}] Load error:`, e.message);
    } finally {
      setIsLoadingInstalled(false);
    }
  };

  // Search Modrinth
  const executeSearch = async () => {
    setIsLoading(true);
    try {
      const api = getAPI();
      const res = await api.content.searchModrinth({
        projectType,
        query: searchQuery.trim(),
        version: selectedVersion,
        loader: selectedLoader,
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        resolution: selectedResolution === 'all' ? undefined : selectedResolution,
        index: selectedSort,
        limit: 24,
      });

      if (res?.success && Array.isArray(res.hits)) {
        setItems(res.hits);
      } else {
        setItems([]);
      }
    } catch (e: any) {
      console.error(`[Modrinth ${projectType}] Search error:`, e.message);
      addToast('error', 'Search Error', e.message || 'Could not fetch data from Modrinth');
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger search on filter changes
  useEffect(() => {
    if (activeView === 'discover') {
      executeSearch();
    } else {
      loadInstalled();
    }
  }, [activeView, selectedVersion, selectedSort, selectedCategory, selectedResolution, selectedLoader]);

  // Install Action
  const handleInstall = async (item: ModrinthContentItem) => {
    setInstallingId(item.id);
    try {
      const api = getAPI();
      const res = await api.content.install({
        projectType,
        projectId: item.id,
        title: item.title,
        slug: item.slug,
        iconUrl: item.iconUrl,
        author: item.author,
        category: item.categories?.[0] || projectType,
        loader: selectedLoader,
        gameVersion: selectedVersion,
      });

      if (res?.success) {
        addToast(
          'success',
          `${badgeText} Installed`,
          `Successfully saved ${res.filename} (${res.sizeMb} MB) directly into your game folder.`
        );
        // Mark locally as installed
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, isInstalled: true, installedFilename: res.filename } : i))
        );
        await loadInstalled();
      } else {
        addToast('error', 'Install Failed', res?.error || 'Could not download from Modrinth.');
      }
    } catch (e: any) {
      addToast('error', 'Install Error', e.message);
    } finally {
      setInstallingId(null);
    }
  };

  // Toggle Installed File
  const handleToggle = async (filename: string) => {
    try {
      const api = getAPI();
      const res = await api.content.toggle(projectType, filename);
      if (res?.success) {
        addToast('info', 'Status Updated', `${res.filename} is now ${res.isEnabled ? 'active' : 'disabled'}.`);
        await loadInstalled();
      }
    } catch (e: any) {
      addToast('error', 'Toggle Error', e.message);
    }
  };

  // Delete Installed File
  const handleDelete = async (filename: string) => {
    if (!window.confirm(`Delete ${filename} permanently from disk?`)) return;
    try {
      const api = getAPI();
      const res = await api.content.delete(projectType, filename);
      if (res?.success) {
        addToast('info', 'File Deleted', `Removed ${filename}`);
        await loadInstalled();
        // Update discover item if visible
        setItems((prev) =>
          prev.map((i) => (i.installedFilename === filename ? { ...i, isInstalled: false, installedFilename: undefined } : i))
        );
      }
    } catch (e: any) {
      addToast('error', 'Delete Error', e.message);
    }
  };

  // Open target folder
  const handleOpenFolder = async () => {
    try {
      const api = getAPI();
      await api.content.openFolder(projectType);
      addToast('info', 'Folder Opened', `Opened ${projectType} directory in File Explorer`);
    } catch (e: any) {
      addToast('error', 'Error', e.message);
    }
  };

  // Import local file
  const handleImportLocal = async () => {
    try {
      const api = getAPI();
      const res = await api.content.importLocal(projectType);
      if (res?.success && res.imported?.length) {
        addToast('success', 'Imported Successfully', `Added ${res.imported.join(', ')} to your ${projectType} folder.`);
        await loadInstalled();
        setActiveView('installed');
      }
    } catch (e: any) {
      addToast('error', 'Import Error', e.message);
    }
  };

  // Filter installed list
  const filteredInstalled = installedItems.filter((f) =>
    f.name.toLowerCase().includes(installedFilter.toLowerCase()) ||
    f.filename.toLowerCase().includes(installedFilter.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in custom-scrollbar">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/30 to-pink-600/20 border border-purple-500/40 flex items-center justify-center shadow-glow-purple">
            <MainIcon className="w-6 h-6 text-pink-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white uppercase tracking-wider">{title}</h1>
              <span className="text-[10px] bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded-full font-bold border border-purple-500/40">
                {badgeText}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenFolder}
            className="flex items-center gap-2 bg-[#161329] hover:bg-purple-900/40 border border-purple-500/30 text-purple-200 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all shadow-sm"
            title="Open real directory on disk"
          >
            <Folder className="w-4 h-4 text-purple-400" />
            <span>Open Folder</span>
          </button>

          <button
            onClick={handleImportLocal}
            className="flex items-center gap-2 bg-[#1c1833] hover:bg-purple-800/40 border border-purple-500/40 text-purple-200 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all"
            title="Import local files"
          >
            <Plus className="w-4 h-4 text-pink-400" />
            <span>Import Local</span>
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
            <span>Discover on Modrinth</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeView === 'discover' ? 'bg-black/30 text-black' : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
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
            <span>Installed</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeView === 'installed' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300'
              }`}
            >
              {installedItems.length}
            </span>
          </button>
        </div>

        {activeView === 'discover' && (
          <a
            href={officialUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-xl"
          >
            <span>{officialUrl.replace('https://', '')}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* ============================================================ */}
      {/* VIEW 1: MODRINTH DISCOVER */}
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
                  placeholder={`Search ${badgeText.toLowerCase()} on Modrinth...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && executeSearch()}
                  className="w-full bg-[#090810] border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/50 transition-all font-medium"
                />
              </div>

              <button
                onClick={executeSearch}
                disabled={isLoading}
                className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-green transition-all disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Search</span>
              </button>

              <button
                onClick={executeSearch}
                disabled={isLoading}
                className="p-2.5 rounded-xl bg-purple-900/30 hover:bg-purple-900/50 border border-purple-500/30 text-purple-300 hover:text-white transition-all"
                title="Refresh Results"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Select Dropdowns Row */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {/* Loader selector if applicable */}
              {loaderOptions && (
                <div className="flex items-center gap-1.5 bg-[#0a0814] px-3 py-1.5 rounded-xl border border-purple-500/20">
                  <span className="text-[11px] text-slate-400 font-bold">Loader:</span>
                  <select
                    value={selectedLoader}
                    onChange={(e) => setSelectedLoader(e.target.value)}
                    className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                  >
                    {loaderOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#12101F] text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Version selector */}
              <div className="flex items-center gap-1.5 bg-[#0a0814] px-3 py-1.5 rounded-xl border border-purple-500/20">
                <span className="text-[11px] text-slate-400 font-bold">Version:</span>
                <select
                  value={selectedVersion}
                  onChange={(e) => setSelectedVersion(e.target.value)}
                  className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                >
                  {versions.map((ver) => (
                    <option key={ver.value} value={ver.value} className="bg-[#12101F] text-white">
                      {ver.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort By selector */}
              <div className="flex items-center gap-1.5 bg-[#0a0814] px-3 py-1.5 rounded-xl border border-purple-500/20">
                <span className="text-[11px] text-slate-400 font-bold">Sort:</span>
                <select
                  value={selectedSort}
                  onChange={(e) => setSelectedSort(e.target.value)}
                  className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#12101F] text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Resolution options for Resource Packs */}
              {resolutionOptions && (
                <div className="flex items-center gap-1.5 bg-[#0a0814] px-3 py-1.5 rounded-xl border border-purple-500/20">
                  <span className="text-[11px] text-slate-400 font-bold">Resolution:</span>
                  <select
                    value={selectedResolution}
                    onChange={(e) => setSelectedResolution(e.target.value)}
                    className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                  >
                    {resolutionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#12101F] text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Category Pills Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
              {categoryOptions.map((cat) => {
                const isSelected = selectedCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-glow-purple border border-purple-400'
                        : 'bg-[#151226] text-slate-400 hover:text-white hover:bg-purple-900/30 border border-purple-500/20'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Grid */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <p className="text-xs text-slate-400 font-mono">Fetching catalog from Modrinth...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-center bg-[#12101F]/40 rounded-2xl border border-purple-500/20 p-8">
              <MainIcon className="w-10 h-10 text-purple-400/50" />
              <h3 className="text-sm font-bold text-white">No results found</h3>
              <p className="text-xs text-slate-400 max-w-md">
                Try searching with different keywords, changing filters, or switching the Minecraft version.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {items.map((item) => {
                const isInstalling = installingId === item.id;
                const isInstalled = item.isInstalled;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#12101F]/85 border border-purple-500/20 hover:border-purple-500/50 backdrop-blur-md transition-all flex flex-col justify-between gap-3 group relative overflow-hidden"
                  >
                    <div className="flex items-start gap-3.5">
                      {item.iconUrl ? (
                        <img
                          src={item.iconUrl}
                          alt={item.title}
                          className="w-12 h-12 rounded-xl object-cover bg-purple-950/60 border border-purple-500/30 flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center flex-shrink-0 text-purple-300">
                          <MainIcon className="w-6 h-6 text-pink-400" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-sm text-white truncate group-hover:text-pink-300 transition-colors">
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">by {item.author}</p>
                        <p className="text-xs text-slate-300/80 line-clamp-2 mt-1.5 leading-relaxed font-normal">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Stats & Categories */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-purple-500/15 pt-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center gap-1 font-mono text-purple-300">
                          <Download className="w-3.5 h-3.5 text-emerald-400" />
                          {item.downloads ? item.downloads.toLocaleString() : '0'}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-purple-300">
                          <Heart className="w-3.5 h-3.5 text-pink-400" />
                          {item.follows ? item.follows.toLocaleString() : '0'}
                        </span>
                      </div>

                      {/* Install / Installed Button */}
                      {isInstalled ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Installed</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleInstall(item)}
                          disabled={isInstalling}
                          className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-xl shadow-glow-purple transition-all disabled:opacity-50"
                        >
                          {isInstalling ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Installing...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>Install</span>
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
      {/* VIEW 2: INSTALLED FILES */}
      {/* ============================================================ */}
      {activeView === 'installed' && (
        <div className="flex flex-col gap-4">
          {/* Search bar for installed */}
          <div className="bg-[#12101F]/90 border border-purple-500/25 p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-xl backdrop-blur-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-purple-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`Filter installed ${badgeText.toLowerCase()}...`}
                value={installedFilter}
                onChange={(e) => setInstalledFilter(e.target.value)}
                className="w-full bg-[#090810] border border-purple-500/30 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 transition-all font-medium"
              />
            </div>

            <button
              onClick={loadInstalled}
              disabled={isLoadingInstalled}
              className="p-2 rounded-xl bg-purple-900/30 hover:bg-purple-900/50 border border-purple-500/30 text-purple-300 hover:text-white transition-all"
              title="Refresh installed list"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingInstalled ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* List of installed items */}
          {isLoadingInstalled ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
              <p className="text-xs text-slate-400">Loading installed files...</p>
            </div>
          ) : filteredInstalled.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center bg-[#12101F]/40 rounded-2xl border border-purple-500/20 p-8">
              <FileArchive className="w-10 h-10 text-purple-400/50" />
              <h3 className="text-sm font-bold text-white">No installed {badgeText.toLowerCase()} yet</h3>
              <p className="text-xs text-slate-400 max-w-md">
                Browse Modrinth in the Discover tab or use the "Import Local" button to add your own files.
              </p>
              <button
                onClick={() => setActiveView('discover')}
                className="mt-2 flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs px-4 py-2 rounded-xl shadow-glow-green"
              >
                <Sparkles className="w-4 h-4" />
                <span>Discover {badgeText} on Modrinth</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredInstalled.map((file) => (
                <div
                  key={file.filename}
                  className={`flex items-center justify-between p-3.5 rounded-2xl bg-[#12101F]/80 border transition-all ${
                    file.isEnabled ? 'border-purple-500/30 hover:border-purple-500/60' : 'border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      onClick={() => handleToggle(file.filename)}
                      className="text-purple-400 hover:text-pink-400 transition-colors"
                      title={file.isEnabled ? 'Disable' : 'Enable'}
                    >
                      {file.isEnabled ? (
                        <ToggleRight className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-slate-500" />
                      )}
                    </button>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-white truncate">{file.name}</span>
                        <span
                          className={`text-[10px] px-2 py-0.2 rounded-full font-bold font-mono border ${
                            file.isEnabled
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {file.isEnabled ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 font-mono">
                        <span className="truncate">{file.filename}</span>
                        <span>•</span>
                        <span>{file.sizeMb} MB</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDelete(file.filename)}
                      className="p-2 rounded-xl bg-red-950/30 hover:bg-red-900/50 border border-red-500/30 text-red-400 hover:text-red-200 transition-all"
                      title="Delete file permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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