import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { Profile, ModrinthContentItem, InstalledContentFile, VersionInfo, ModConflict } from '../types/launcher';
import {
  Layers,
  Plus,
  Copy,
  Trash2,
  Folder,
  Check,
  Play,
  Edit3,
  X,
  Box,
  Search,
  Download,
  Loader2,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  HardDrive,
  Heart,
  ExternalLink,
  ShieldAlert,
  Archive,
  Upload,
  ShieldCheck,
  Cpu,
} from 'lucide-react';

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
    addToast,
    profileModCounts,
    loadProfileModCounts,
    exportModpack,
    importModpack,
  } = useLauncherStore();

  // Create / Edit Profile Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Partial<Profile> | null>(null);

  // Available Minecraft Versions from Mojang Metadata
  const [availableVersions, setAvailableVersions] = useState<VersionInfo[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);

  // Add Mods to Version Modal State
  const [activeVersionForMods, setActiveVersionForMods] = useState<Profile | null>(null);
  const [versionModalTab, setVersionModalTab] = useState<'discover' | 'installed' | 'conflicts'>('discover');

  // Mod Conflicts State
  const [activeConflicts, setActiveConflicts] = useState<ModConflict[]>([]);
  const [isLoadingConflicts, setIsLoadingConflicts] = useState(false);

  // Modrinth Search for Version
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [discoverMods, setDiscoverMods] = useState<ModrinthContentItem[]>([]);
  const [isLoadingDiscover, setIsLoadingDiscover] = useState(false);
  const [addingModId, setAddingModId] = useState<string | null>(null);

  // Installed Mods in Version
  const [versionInstalledMods, setVersionInstalledMods] = useState<InstalledContentFile[]>([]);
  const [isLoadingInstalled, setIsLoadingInstalled] = useState(false);
  const [installedFilter, setInstalledFilter] = useState('');

  const modrinthCategories = [
    { label: 'All', value: 'All' },
    { label: 'Optimization', value: 'optimization' },
    { label: 'Visuals', value: 'visuals' },
    { label: 'HUD & UI', value: 'hud' },
    { label: 'Adventure', value: 'adventure' },
    { label: 'Technology', value: 'technology' },
    { label: 'Utility', value: 'utility' },
    { label: 'Storage', value: 'storage' },
  ];

  useEffect(() => {
    loadProfileModCounts();
    loadAvailableVersions();
  }, [profiles]);

  const loadAvailableVersions = async () => {
    setIsLoadingVersions(true);
    try {
      const api = getAPI();
      const res = await api.versions?.getAvailable?.();
      if (res?.success && res.versions) {
        setAvailableVersions(res.versions);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingVersions(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingProfile({
      name: 'Custom Fabric 1.21.4',
      version: '1.21.4',
      loader: 'fabric',
      ram: 4,
      safeMode: false,
      jvmArguments: '-XX:+UseG1GC -XX:+ParallelRefProcEnabled -Dfile.encoding=UTF-8',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Profile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProfile({ ...p });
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

  // Open "Add Mods to Version" Modal
  const handleOpenAddMods = (p: Profile, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveVersionForMods(p);
    setVersionModalTab('discover');
    setSearchQuery('');
    setSelectedCategory('All');
    checkProfileConflicts(p.id);
  };

  const checkProfileConflicts = async (profileId: string) => {
    setIsLoadingConflicts(true);
    try {
      const api = getAPI();
      const res = await api.mods?.checkConflicts?.(profileId);
      setActiveConflicts(res?.conflicts || []);
    } catch {
      setActiveConflicts([]);
    } finally {
      setIsLoadingConflicts(false);
    }
  };

  // Load Installed Mods for Active Version
  const loadVersionInstalledMods = async (profileId?: string) => {
    setIsLoadingInstalled(true);
    try {
      const api = getAPI();
      const list = await api.versions?.getMods?.(profileId);
      setVersionInstalledMods(list || []);
      await loadProfileModCounts();
    } catch (e: any) {
      console.warn('[Version Mods Load Error]:', e.message);
    } finally {
      setIsLoadingInstalled(false);
    }
  };

  // Search Modrinth for Active Version
  const searchModsForVersion = async () => {
    if (!activeVersionForMods) return;
    setIsLoadingDiscover(true);
    try {
      const api = getAPI();
      const res = await api.content.searchModrinth({
        projectType: 'mod',
        query: searchQuery.trim(),
        loader: activeVersionForMods.loader === 'vanilla' ? 'all' : activeVersionForMods.loader,
        version: activeVersionForMods.version,
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        limit: 24,
      });

      if (res?.success) {
        setDiscoverMods(res.hits || []);
      }
    } catch (e: any) {
      console.error('[Search Modrinth Error]:', e.message);
    } finally {
      setIsLoadingDiscover(false);
    }
  };

  useEffect(() => {
    if (activeVersionForMods) {
      if (versionModalTab === 'discover') {
        searchModsForVersion();
      } else if (versionModalTab === 'installed') {
        loadVersionInstalledMods(activeVersionForMods.id);
      } else if (versionModalTab === 'conflicts') {
        checkProfileConflicts(activeVersionForMods.id);
      }
    }
  }, [activeVersionForMods, versionModalTab, selectedCategory]);

  // Install Mod into Active Version
  const handleInstallToVersion = async (item: ModrinthContentItem) => {
    if (!activeVersionForMods) return;
    setAddingModId(item.id);
    try {
      const api = getAPI();
      const res = await api.versions.installMod({
        profileId: activeVersionForMods.id,
        projectId: item.id,
        title: item.title,
        slug: item.slug,
        iconUrl: item.iconUrl,
        author: item.author,
        category: item.categories?.[0] || 'Optimization',
        loader: activeVersionForMods.loader === 'vanilla' ? 'fabric' : activeVersionForMods.loader,
        gameVersion: activeVersionForMods.version,
      });

      if (res?.success) {
        addToast(
          'success',
          'Mod Installed!',
          `Added ${res.filename} (${res.sizeMb} MB) directly into "${activeVersionForMods.name}".`
        );
        // Automatically resolve dependencies
        await api.mods?.resolveDependencies?.({ profileId: activeVersionForMods.id, projectId: item.id });
        await loadProfileModCounts();
        setDiscoverMods((prev) =>
          prev.map((m) => (m.id === item.id ? { ...m, isInstalled: true, installedFilename: res.filename } : m))
        );
      } else {
        addToast('error', 'Install Failed', res?.error || 'Could not download mod.');
      }
    } catch (e: any) {
      addToast('error', 'Install Error', e.message);
    } finally {
      setAddingModId(null);
    }
  };

  // Toggle Installed Mod in Version
  const handleToggleVersionMod = async (filename: string) => {
    if (!activeVersionForMods) return;
    try {
      const api = getAPI();
      const res = await api.versions.toggleMod(activeVersionForMods.id, filename);
      if (res?.success) {
        addToast(
          'info',
          'Mod Status Updated',
          `${filename} is now ${res.isEnabled ? 'Enabled' : 'Disabled'} for "${activeVersionForMods.name}".`
        );
        await loadVersionInstalledMods(activeVersionForMods.id);
      }
    } catch (e: any) {
      addToast('error', 'Toggle Error', e.message);
    }
  };

  // Delete Installed Mod in Version
  const handleDeleteVersionMod = async (filename: string) => {
    if (!activeVersionForMods) return;
    if (!window.confirm(`Delete ${filename} from this profile?`)) return;
    try {
      const api = getAPI();
      const res = await api.versions.deleteMod(activeVersionForMods.id, filename);
      if (res?.success) {
        addToast('info', 'Mod Deleted', `Removed ${filename} from "${activeVersionForMods.name}".`);
        await loadVersionInstalledMods(activeVersionForMods.id);
        setDiscoverMods((prev) =>
          prev.map((m) => (m.installedFilename === filename ? { ...m, isInstalled: false, installedFilename: undefined } : m))
        );
      }
    } catch (e: any) {
      addToast('error', 'Delete Error', e.message);
    }
  };

  // Open Version Mods Folder
  const handleOpenVersionModsFolder = async () => {
    if (!activeVersionForMods) return;
    try {
      const api = getAPI();
      await api.versions.openModsFolder(activeVersionForMods.id);
      addToast('info', 'Folder Opened', `Opened mods directory for "${activeVersionForMods.name}"`);
    } catch (e: any) {
      addToast('error', 'Error', e.message);
    }
  };

  // Import Local .jar into this Version
  const handleImportLocalMod = async () => {
    if (!activeVersionForMods) return;
    try {
      const api = getAPI();
      const res = await api.versions.importLocalMod(activeVersionForMods.id);
      if (res?.success && res.imported?.length) {
        addToast('success', 'Imported Successfully', `Added ${res.imported.join(', ')} to "${activeVersionForMods.name}".`);
        await loadVersionInstalledMods(activeVersionForMods.id);
        setVersionModalTab('installed');
      }
    } catch (e: any) {
      addToast('error', 'Import Error', e.message);
    }
  };

  const filteredInstalledMods = versionInstalledMods.filter((f) =>
    f.name.toLowerCase().includes(installedFilter.toLowerCase()) ||
    f.filename.toLowerCase().includes(installedFilter.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in custom-scrollbar">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-pink-400" />
              MINECRAFT VERSIONS & PROFILES MANAGER
            </h1>
            <span className="text-[10px] bg-purple-900/60 text-purple-300 font-bold px-2 py-0.5 rounded-full border border-purple-500/40 font-mono">
              {profiles.length} PROFILES
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Create independent Minecraft profiles with isolated mod directories, loaders, and custom Java settings.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => importModpack()}
            className="flex items-center gap-2 bg-[#171426] hover:bg-purple-900/40 border border-purple-500/40 text-purple-300 hover:text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all shadow-sm"
            title="Import Modpack from .zip"
          >
            <Upload className="w-4 h-4 text-pink-400" />
            <span>Import Modpack</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-glow-purple transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Profile</span>
          </button>
        </div>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {profiles.map((p) => {
          const isSelected = selectedProfile?.id === p.id;
          const modCount = profileModCounts[p.id] ?? (p.loader === 'vanilla' ? 0 : 4);

          return (
            <div
              key={p.id}
              onClick={() => setSelectedProfile(p)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                isSelected
                  ? 'bg-[#161226]/95 border-purple-500 shadow-glow-purple'
                  : 'bg-[#12101C]/80 border-purple-500/20 hover:border-purple-500/50 hover:bg-[#161324]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0 ${
                      p.loader === 'fabric'
                        ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                        : p.loader === 'forge'
                        ? 'bg-orange-600/20 text-orange-300 border border-orange-500/40'
                        : p.loader === 'neoforge'
                        ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                        : p.loader === 'quilt'
                        ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40'
                        : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {p.loader.slice(0, 3).toUpperCase()}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-sm text-white">{p.name}</h3>
                      {isSelected && (
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono border border-emerald-500/40 font-bold">
                          ACTIVE
                        </span>
                      )}
                      <span className="text-[9px] bg-purple-900/40 text-purple-300 px-2 py-0.5 rounded-full font-mono border border-purple-500/30 font-bold">
                        {p.loader.toUpperCase()}
                      </span>
                      {p.safeMode && (
                        <span className="text-[9px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-mono border border-amber-500/40 font-bold">
                          SAFE MODE
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-purple-300/70 font-mono mt-0.5 flex-wrap">
                      <span>MC {p.version}</span>
                      <span>•</span>
                      <span>{p.ram} GB RAM</span>
                      <span>•</span>
                      <span className="text-emerald-400 font-bold">
                        {p.loader === 'vanilla' ? 'Vanilla (No Mods)' : `${modCount} Mods`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => exportModpack(p.id)}
                    className="p-1.5 text-slate-400 hover:text-pink-300 rounded-lg hover:bg-white/10 transition-colors"
                    title="Export Modpack (.zip)"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleOpenEdit(p, e)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                    title="Edit Profile Settings"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openProfileFolder(p.gameDir)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                    title="Open Isolated Profile Directory"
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

              {/* Bottom Actions Row */}
              <div
                className="flex items-center justify-between pt-3 border-t border-purple-500/15"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Add Mods Button specifically for this Version */}
                <button
                  onClick={(e) => handleOpenAddMods(p, e)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 border border-purple-500/40 text-purple-200 hover:text-white font-extrabold text-xs transition-all shadow-sm group"
                  title="Add or manage mods for this profile"
                >
                  <Box className="w-3.5 h-3.5 text-pink-400 group-hover:scale-110 transition-transform" />
                  <span>Manage Mods</span>
                  <span className="text-[10px] bg-pink-500/20 text-pink-300 font-mono px-1.5 py-0.2 rounded-full border border-pink-500/30">
                    {p.loader === 'vanilla' ? '0' : modCount}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedProfile(p);
                      launchGame();
                    }}
                    disabled={isLaunching || gameRunning}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs shadow-glow-green transition-all disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play This</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* ADD MODS TO VERSION MODAL */}
      {/* ============================================================ */}
      {activeVersionForMods && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-4xl max-h-[90vh] bg-[#12101F] border border-purple-500/40 rounded-3xl p-6 flex flex-col gap-4 shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-purple-500/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/40 to-pink-600/30 border border-purple-500/40 flex items-center justify-center">
                  <Box className="w-5 h-5 text-pink-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-black text-base text-white uppercase tracking-wider">
                      Mods for {activeVersionForMods.name}
                    </h2>
                    <span className="text-[10px] bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded-full font-mono font-bold border border-purple-500/30">
                      MC {activeVersionForMods.version} • {activeVersionForMods.loader.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Isolated profile storage: <span className="font-mono text-purple-300/80">{activeVersionForMods.gameDir || 'Default directory'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenVersionModsFolder}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17142a] hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs transition-all"
                  title="Open this version's mods directory on disk"
                >
                  <Folder className="w-3.5 h-3.5 text-purple-400" />
                  <span>Mods Folder</span>
                </button>

                <button
                  onClick={handleImportLocalMod}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1c1833] hover:bg-purple-800/40 border border-purple-500/40 text-purple-200 hover:text-white font-bold text-xs transition-all"
                  title="Import a custom .jar file from your computer"
                >
                  <Plus className="w-3.5 h-3.5 text-pink-400" />
                  <span>Import .jar</span>
                </button>

                <button
                  onClick={() => setActiveVersionForMods(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors ml-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Sub-Tab Switcher */}
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-2">
              <div className="flex items-center gap-2 bg-[#0a0814] p-1 rounded-xl border border-purple-500/20">
                <button
                  onClick={() => setVersionModalTab('discover')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    versionModalTab === 'discover'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-glow-green'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Discover Mods (Modrinth)</span>
                  <span className="text-[9px] bg-black/20 text-black px-1.5 py-0.2 rounded-full font-mono">
                    ONLINE
                  </span>
                </button>

                <button
                  onClick={() => setVersionModalTab('installed')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    versionModalTab === 'installed'
                      ? 'bg-purple-600 text-white shadow-glow-purple border border-purple-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Installed in Profile</span>
                  <span className="text-[9px] bg-white/20 text-white px-1.5 py-0.2 rounded-full font-mono">
                    {versionInstalledMods.length}
                  </span>
                </button>

                <button
                  onClick={() => setVersionModalTab('conflicts')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    versionModalTab === 'conflicts'
                      ? 'bg-amber-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Conflict Detection</span>
                  {activeConflicts.length > 0 && (
                    <span className="text-[9px] bg-red-500 text-white px-1.5 py-0.2 rounded-full font-mono font-bold">
                      {activeConflicts.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-4 pr-1">
              {versionModalTab === 'discover' && (
                <div className="flex flex-col gap-3.5">
                  {/* Search and Categories Bar */}
                  <div className="flex flex-col gap-2.5 bg-[#090714] p-3 rounded-2xl border border-purple-500/20">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search compatible mods (e.g. Sodium, Iris, Lithium, Xaero's)..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && searchModsForVersion()}
                          className="w-full bg-[#120f22] border border-purple-500/30 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 font-medium"
                        />
                      </div>
                      <button
                        onClick={searchModsForVersion}
                        className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-xs rounded-xl shadow-glow-green"
                      >
                        Search
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                      {modrinthCategories.map((c) => (
                        <button
                          key={c.value}
                          onClick={() => setSelectedCategory(c.value)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap ${
                            selectedCategory === c.value
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Results Grid */}
                  {isLoadingDiscover ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                      <span className="text-xs text-slate-400 font-mono">Querying Modrinth API...</span>
                    </div>
                  ) : discoverMods.length === 0 ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2 text-center text-slate-500">
                      <Box className="w-8 h-8 opacity-40" />
                      <span className="text-xs">No compatible mods found for this query.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {discoverMods.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-[#161226]/80 border border-purple-500/25 flex flex-col justify-between gap-2.5 hover:border-purple-500/50 transition-all"
                        >
                          <div className="flex items-start gap-3">
                            {item.iconUrl ? (
                              <img
                                src={item.iconUrl}
                                alt={item.title}
                                className="w-10 h-10 rounded-xl object-contain bg-[#0a0814] p-1 border border-purple-500/20 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-purple-900/30 flex items-center justify-center text-purple-400 shrink-0">
                                <Box className="w-5 h-5" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <h4 className="font-extrabold text-xs text-white truncate">{item.title}</h4>
                              <p className="text-[10px] text-slate-400 truncate">by {item.author}</p>
                              <p className="text-[10px] text-slate-300 line-clamp-1 mt-1 font-normal">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-purple-500/15">
                            <span className="text-[9px] text-slate-400 font-mono">
                              {item.downloads ? (item.downloads / 1000).toFixed(0) + 'k dl' : ''}
                            </span>

                            {item.isInstalled ? (
                              <span className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold">
                                <Check className="w-3 h-3" />
                                <span>Installed</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => handleInstallToVersion(item)}
                                disabled={addingModId === item.id}
                                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-extrabold text-[11px] shadow-glow-green hover:scale-[1.02] transition-all disabled:opacity-50"
                              >
                                {addingModId === item.id ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin text-black" />
                                    <span>Installing...</span>
                                  </>
                                ) : (
                                  <>
                                    <Download className="w-3 h-3 text-black stroke-[3]" />
                                    <span>Install Mod</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {versionModalTab === 'installed' && (
                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter installed mods in this profile..."
                      value={installedFilter}
                      onChange={(e) => setInstalledFilter(e.target.value)}
                      className="w-full bg-[#0a0814] border border-purple-500/30 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 font-medium"
                    />
                  </div>

                  {isLoadingInstalled ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                      <span className="text-xs text-slate-400 font-mono">Scanning profile directory...</span>
                    </div>
                  ) : filteredInstalledMods.length === 0 ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2 text-center text-slate-500">
                      <Box className="w-8 h-8 opacity-40" />
                      <span className="text-xs">No mods installed in this profile.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {filteredInstalledMods.map((file) => (
                        <div
                          key={file.filename}
                          className="p-3 rounded-xl bg-[#141024]/80 border border-purple-500/20 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              onClick={() => handleToggleVersionMod(file.filename)}
                              className="text-slate-400 hover:text-white"
                              title="Toggle Enable / Disable"
                            >
                              {file.isEnabled ? (
                                <ToggleRight className="w-6 h-6 text-emerald-400 fill-emerald-400/20" />
                              ) : (
                                <ToggleLeft className="w-6 h-6 text-slate-500" />
                              )}
                            </button>

                            <div className="flex flex-col min-w-0">
                              <h4 className="font-extrabold text-xs text-white truncate">{file.name}</h4>
                              <span className="text-[10px] text-slate-400 font-mono truncate">
                                {file.filename} • {file.sizeMb} MB
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteVersionMod(file.filename)}
                            className="p-1.5 rounded-lg bg-red-950/30 hover:bg-red-900/50 border border-red-500/30 text-red-400 hover:text-red-200 transition-all"
                            title="Delete Mod"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {versionModalTab === 'conflicts' && (
                <div className="flex flex-col gap-3">
                  {isLoadingConflicts ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                      <span className="text-xs text-slate-400 font-mono">Checking dependencies and conflicts...</span>
                    </div>
                  ) : activeConflicts.length === 0 ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#0e1713] border border-emerald-500/30 rounded-2xl text-center p-6">
                      <ShieldCheck className="w-12 h-12 text-emerald-400" />
                      <h3 className="text-sm font-extrabold text-white">No Conflicts Detected</h3>
                      <p className="text-xs text-slate-400 max-w-sm">
                        All installed mods in this profile are compatible with Minecraft {activeVersionForMods.version} ({activeVersionForMods.loader}).
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {activeConflicts.map((c, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-xl bg-[#201015] border border-red-500/40 flex items-start gap-3"
                        >
                          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-extrabold text-xs text-red-200">{c.modA} {c.modB ? `vs ${c.modB}` : ''}</h4>
                            <p className="text-[11px] text-red-300/80 mt-0.5">{c.reason}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* CREATE / EDIT PROFILE MODAL */}
      {/* ============================================================ */}
      {isModalOpen && editingProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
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
                    {availableVersions.length > 0 ? (
                      availableVersions.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.id} {v.type === 'snapshot' ? '(Snapshot)' : ''}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="1.21.4">1.21.4 (Latest)</option>
                        <option value="1.21.1">1.21.1</option>
                        <option value="1.20.4">1.20.4</option>
                        <option value="1.20.1">1.20.1</option>
                        <option value="1.19.4">1.19.4</option>
                        <option value="1.16.5">1.16.5</option>
                        <option value="1.8.9">1.8.9 (PvP Legacy)</option>
                      </>
                    )}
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
                    <option value="quilt">Quilt</option>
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

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Custom JVM Arguments (Optional)</label>
                <input
                  type="text"
                  placeholder="-XX:+UseG1GC -XX:+ParallelRefProcEnabled"
                  value={editingProfile.jvmArguments || ''}
                  onChange={(e) => setEditingProfile({ ...editingProfile, jvmArguments: e.target.value })}
                  className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500 font-mono text-[11px]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="safeModeCheckbox"
                  checked={!!editingProfile.safeMode}
                  onChange={(e) => setEditingProfile({ ...editingProfile, safeMode: e.target.checked })}
                  className="w-4 h-4 rounded border-purple-500/40 text-pink-500 accent-pink-500 cursor-pointer"
                />
                <label htmlFor="safeModeCheckbox" className="text-xs text-slate-300 font-medium cursor-pointer">
                  Safe Mode (Disable third-party mods during crash recovery)
                </label>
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
