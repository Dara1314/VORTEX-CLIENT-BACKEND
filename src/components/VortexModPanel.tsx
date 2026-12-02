import React, { useEffect, useState } from 'react';
import { getAPI } from '../services/api';
import { useLauncherStore } from '../store/useLauncherStore';
import {
  ShieldCheck,
  Download,
  RefreshCw,
  Wrench,
  Trash2,
  Folder,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Layers,
  Terminal,
  Upload,
  FileJson,
  Keyboard,
  Plus,
  Edit3,
  Star,
} from 'lucide-react';

const KEY_CHOICES: { label: string; code: number }[] = [
  { label: 'F1 (Default)', code: 290 },
  { label: 'F2', code: 291 },
  { label: 'F4', code: 293 },
  { label: 'Right Shift', code: 344 },
  { label: 'Right Ctrl', code: 345 },
  { label: 'Grave (`)', code: 96 },
];

export const VortexModPanel: React.FC = () => {
  const api = getAPI();
  const { selectedProfile, addToast, loadMods } = useLauncherStore();
  const gameDir = selectedProfile?.gameDir;

  const [subTab, setSubTab] = useState<'mod' | 'modules' | 'profiles' | 'debug'>('mod');
  const [status, setStatus] = useState<any>(null);
  const [bundle, setBundle] = useState<any>(null);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [newProfileName, setNewProfileName] = useState('');
  const [renamingName, setRenamingName] = useState<string | null>(null);

  const refreshAll = async () => {
    setLoading(true);
    try {
      const [st, bnd, dbg] = await Promise.all([
        api.vortexMod?.getStatus?.(gameDir),
        api.vortexMod?.getConfigBundle?.(gameDir),
        api.vortexMod?.getDebug?.(gameDir),
      ]);
      if (st) setStatus(st);
      if (bnd) setBundle(bnd);
      if (dbg) setDebugInfo(dbg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAll();
  }, [gameDir]);

  const handleInstallAction = async (action: 'install' | 'update' | 'repair') => {
    setLoading(true);
    try {
      const res = await api.vortexMod?.[action]?.(gameDir);
      if (res?.success) {
        addToast('success', 'VORTEX F1 Mod', res.message || `Action ${action} succeeded.`);
        await refreshAll();
        await loadMods();
      } else {
        addToast('error', 'Mod Error', res?.error || 'Failed to update VORTEX F1 Mod.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveConfirmed = async () => {
    setConfirmRemoveOpen(false);
    setLoading(true);
    try {
      const res = await api.vortexMod?.remove?.(gameDir, true);
      if (res?.success) {
        addToast('info', 'Mod Removed', res.message || 'VORTEX F1 Mod removed from instance.');
        await refreshAll();
        await loadMods();
      } else {
        addToast('error', 'Remove Failed', res?.error || 'Could not remove mod.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleModule = async (modId: string) => {
    if (!bundle?.modules?.modules?.[modId]) return;
    const nextModules = {
      ...bundle.modules,
      modules: {
        ...bundle.modules.modules,
        [modId]: {
          ...bundle.modules.modules[modId],
          enabled: !bundle.modules.modules[modId].enabled,
        },
      },
    };
    await api.vortexMod?.saveConfigBundle?.(gameDir, { modules: nextModules });
    setBundle({ ...bundle, modules: nextModules });
    addToast('info', 'Module Synced', `${modId} updated in .minecraft/config/vortex/modules.json`);
  };

  const handleChangeShortcut = async (code: number, label: string) => {
    const cleanName = label.split(' ')[0];
    const nextConfig = {
      ...(bundle?.config || {}),
      menuKeyCode: code,
      menuKeyName: cleanName,
    };
    await api.vortexMod?.saveConfigBundle?.(gameDir, { config: nextConfig });
    setBundle({ ...bundle, config: nextConfig });
    addToast('success', 'Shortcut Updated', `In-game menu shortcut set to ${cleanName}`);
  };

  const handleCreateOrRenameProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProfileName.trim();
    if (!clean || !bundle?.profiles) return;

    const profs = { ...(bundle.profiles.profiles || {}) };
    let active = bundle.profiles.activeProfile || 'Default';
    let def = bundle.profiles.defaultProfile || 'Default';

    if (renamingName && profs[renamingName]) {
      const copied = { ...profs[renamingName], name: clean, updatedAt: new Date().toISOString() };
      delete profs[renamingName];
      profs[clean] = copied;
      if (active === renamingName) active = clean;
      if (def === renamingName) def = clean;
      setRenamingName(null);
      addToast('success', 'Profile Renamed', `Renamed to "${clean}"`);
    } else {
      const moduleStates: Record<string, boolean> = {};
      Object.entries(bundle.modules?.modules || {}).forEach(([k, v]: [string, any]) => {
        moduleStates[k] = Boolean(v?.enabled);
      });
      profs[clean] = {
        name: clean,
        updatedAt: new Date().toISOString(),
        moduleStates,
        moduleSettings: {},
        hudLayouts: bundle.hud?.widgets || {},
      };
      active = clean;
      addToast('success', 'Profile Created', `Created profile "${clean}"`);
    }

    const nextProfiles = { activeProfile: active, defaultProfile: def, profiles: profs };
    await api.vortexMod?.saveConfigBundle?.(gameDir, { profiles: nextProfiles });
    setNewProfileName('');
    await refreshAll();
  };

  const handleLoadProfile = async (name: string) => {
    const p = bundle?.profiles?.profiles?.[name];
    if (!p) return;
    const nextModules = { modules: { ...(bundle.modules?.modules || {}) } };
    Object.entries(p.moduleStates || {}).forEach(([id, enabled]) => {
      if (nextModules.modules[id]) {
        nextModules.modules[id] = { ...nextModules.modules[id], enabled: Boolean(enabled) };
      }
    });
    const nextProfiles = { ...bundle.profiles, activeProfile: name };
    await api.vortexMod?.saveConfigBundle?.(gameDir, { modules: nextModules, profiles: nextProfiles });
    await refreshAll();
    addToast('success', 'Profile Applied', `Loaded "${name}" and synced to Minecraft.`);
  };

  const handleSetDefaultProfile = async (name: string) => {
    const nextProfiles = { ...bundle.profiles, defaultProfile: name };
    await api.vortexMod?.saveConfigBundle?.(gameDir, { profiles: nextProfiles });
    await refreshAll();
    addToast('info', 'Default Profile', `"${name}" marked as default.`);
  };

  const handleDeleteProfile = async (name: string) => {
    const profs = { ...(bundle?.profiles?.profiles || {}) };
    const keys = Object.keys(profs);
    if (keys.length <= 1) return;
    delete profs[name];
    const remaining = Object.keys(profs);
    const nextDef = bundle.profiles.defaultProfile === name ? remaining[0] : bundle.profiles.defaultProfile;
    const nextActive = bundle.profiles.activeProfile === name ? nextDef : bundle.profiles.activeProfile;
    await api.vortexMod?.saveConfigBundle?.(gameDir, {
      profiles: { activeProfile: nextActive, defaultProfile: nextDef, profiles: profs },
    });
    await refreshAll();
  };

  const handleExportProfile = async (name: string) => {
    const p = bundle?.profiles?.profiles?.[name];
    if (!p) return;
    const res = await api.vortexMod?.exportProfileJson?.(JSON.stringify(p, null, 2), name);
    if (res?.success) addToast('success', 'Exported JSON', `Saved ${res.path}`);
  };

  const handleImportProfile = async () => {
    const res = await api.vortexMod?.importProfileJson?.();
    if (res?.success && res.parsed) {
      const name = res.parsed.name || res.filename || `Imported-${Date.now() % 1000}`;
      const profs = { ...(bundle?.profiles?.profiles || {}), [name]: { ...res.parsed, name } };
      await api.vortexMod?.saveConfigBundle?.(gameDir, {
        profiles: { ...bundle.profiles, profiles: profs, activeProfile: name },
      });
      await refreshAll();
      addToast('success', 'Imported JSON', `Imported profile "${name}"`);
    }
  };

  const handleResetConfirmed = async () => {
    setConfirmResetOpen(false);
    await api.vortexMod?.resetConfigs?.(gameDir, true);
    await refreshAll();
    addToast('info', 'Configs Reset', 'Restored default F1 menu modules, HUD positions, and profiles.');
  };

  const modulesMap = bundle?.modules?.modules || {};
  const profileNames = Object.keys(bundle?.profiles?.profiles || {});

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Top Status Banner */}
      <div className="bg-gradient-to-r from-[#1a0d16] via-[#141022] to-[#0e0c18] border border-red-500/35 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-red-600/20 border border-red-500/50 flex items-center justify-center text-red-400 flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-white uppercase tracking-wider">
                VORTEX F1 In-Game Mod Menu (`vortex_f1`)
              </h2>
              <span
                className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  status?.vortexModStatus === 'INSTALLED'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : status?.vortexModStatus === 'OUTDATED' || status?.vortexModStatus === 'CORRUPTED'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                }`}
              >
                {status?.vortexModStatus || 'CHECKING...'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              In-game Fabric 1.21.4 HUD & PvP menu (Press <span className="text-red-400 font-bold font-mono">{bundle?.config?.menuKeyName || 'F1'}</span> inside Minecraft). Syncs directly with <span className="font-mono text-purple-300">{status?.configDir || '.../config/vortex'}</span>.
            </p>
          </div>
        </div>

        {/* Install / Update / Repair / Remove Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {!status?.vortexModInstalled ? (
            <button
              onClick={() => handleInstallAction('install')}
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install Mod</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => handleInstallAction('update')}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Update</span>
              </button>
              <button
                onClick={() => handleInstallAction('repair')}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1b172c] hover:bg-purple-900/50 border border-purple-500/35 text-purple-200 font-bold text-xs transition-all"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Repair</span>
              </button>
              <button
                onClick={() => setConfirmRemoveOpen(true)}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/40 text-rose-200 font-bold text-xs transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </>
          )}
          <button
            onClick={() => api.vortexMod?.openConfigFolder?.(gameDir)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#161326] hover:bg-white/10 border border-white/10 text-slate-200 font-bold text-xs transition-all"
          >
            <Folder className="w-3.5 h-3.5 text-amber-400" />
            <span>Config Folder</span>
          </button>
        </div>
      </div>

      {/* Confirm Removal Modal */}
      {confirmRemoveOpen && (
        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs text-rose-100">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>Confirm removal of <span className="font-mono font-bold">vortex-f1-{status?.bundledModVersion}.jar</span> from this instance's mods folder? Your saved configs remain untouched.</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setConfirmRemoveOpen(false)} className="px-3 py-1.5 rounded-lg bg-black/40 text-xs font-bold text-slate-300">Cancel</button>
            <button onClick={handleRemoveConfirmed} className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs font-black text-white">Confirm Remove</button>
          </div>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-purple-500/20 pb-2">
        {[
          { id: 'mod', label: 'Installation & Dependencies', icon: ShieldCheck },
          { id: 'modules', label: 'Modules & HUD Sync', icon: Sliders },
          { id: 'profiles', label: 'Profile Manager', icon: Layers },
          { id: 'debug', label: 'VORTEX Debug', icon: Terminal },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                active ? 'bg-red-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INSTALLATION & ENVIRONMENT DETECTION */}
      {subTab === 'mod' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#12101E]/90 border border-purple-500/25 rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Environment & Dependency Detection</h3>
            <div className="flex flex-col gap-2 text-xs">
              {[
                { label: 'Minecraft 1.21.4 Client', ok: status?.minecraftInstalled, detail: status?.minecraftInstalled ? 'Verified (1.21.4)' : 'Missing' },
                { label: 'Fabric Loader (1.21.4)', ok: status?.fabricInstalled, detail: status?.fabricLoaderVersion ? `v${status.fabricLoaderVersion}` : 'Missing' },
                { label: 'Fabric API Dependency', ok: status?.fabricApiInstalled, detail: status?.fabricApiVersion || 'Missing' },
                { label: 'VORTEX F1 Mod (`vortex_f1`)', ok: status?.vortexModInstalled, detail: status?.installedModVersion ? `v${status.installedModVersion}` : 'Not Installed' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between p-2.5 rounded-xl bg-[#0b0914] border border-white/5">
                  <span className="text-slate-300 font-semibold">{row.label}</span>
                  <span className={`flex items-center gap-1 font-mono font-bold text-[11px] ${row.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {row.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {row.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#12101E]/90 border border-purple-500/25 rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-red-400" />
                In-Game Menu Shortcut & Config Safety
              </h3>
              <p className="text-[11px] text-slate-400">
                Choose the keybind that opens the VORTEX Mod Menu inside Minecraft gameplay (F1 prevents accidental HUD hiding while active).
              </p>
              <div className="grid grid-cols-3 gap-2">
                {KEY_CHOICES.map((k) => {
                  const selected = (bundle?.config?.menuKeyCode || 290) === k.code;
                  return (
                    <button
                      key={k.code}
                      onClick={() => handleChangeShortcut(k.code, k.label)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                        selected
                          ? 'bg-red-600/25 border-red-500 text-red-200'
                          : 'bg-[#0b0914] border-white/10 text-slate-300 hover:border-purple-400/50'
                      }`}
                    >
                      {k.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="text-[11px] text-slate-400 font-mono truncate max-w-[240px]">
                Game Dir: {status?.gameDir}
              </span>
              {!confirmResetOpen ? (
                <button
                  onClick={() => setConfirmResetOpen(true)}
                  className="text-[11px] font-bold text-rose-400 hover:text-rose-300"
                >
                  Reset Configs...
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button onClick={() => setConfirmResetOpen(false)} className="text-[11px] text-slate-400">Cancel</button>
                  <button onClick={handleResetConfirmed} className="text-[11px] font-bold text-rose-400 underline">Confirm Reset</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE MODULES & HUD SYNC */}
      {subTab === 'modules' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(modulesMap).map(([id, mod]: [string, any]) => (
            <button
              key={id}
              onClick={() => handleToggleModule(id)}
              className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2 transition-all ${
                mod?.enabled
                  ? 'bg-[#171225] border-emerald-500/50 shadow-[0_0_12px_rgba(34,197,94,0.18)]'
                  : 'bg-[#110f1b] border-white/10 hover:border-purple-500/40'
              }`}
            >
              <span className="text-xs font-extrabold text-white capitalize">
                {id.replace(/_/g, ' ')}
              </span>
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full w-fit ${
                  mod?.enabled ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {mod?.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* TAB 3: PROFILE MANAGER */}
      {subTab === 'profiles' && (
        <div className="flex flex-col gap-4 bg-[#12101E]/90 border border-purple-500/25 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handleCreateOrRenameProfile} className="flex items-center gap-2 flex-1 min-w-[240px]">
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder={renamingName ? `Rename "${renamingName}" to...` : 'New profile name (e.g. Hypixel PvP)...'}
                className="flex-1 bg-[#0a0912] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
              <button
                type="submit"
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{renamingName ? 'Save Rename' : 'Create'}</span>
              </button>
            </form>

            <button
              onClick={handleImportProfile}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1a162d] hover:bg-purple-900/40 border border-purple-500/35 text-xs font-bold text-purple-200"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {profileNames.map((name) => {
              const isActive = bundle?.profiles?.activeProfile === name;
              const isDefault = bundle?.profiles?.defaultProfile === name;
              return (
                <div
                  key={name}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    isActive ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-[#0b0914] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-white">{name}</span>
                    {isDefault && <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full">Default</span>}
                    {isActive && <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">Active</span>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => handleLoadProfile(name)} className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-bold">Load</button>
                    <button onClick={() => handleSetDefaultProfile(name)} className="p-1.5 rounded-lg bg-[#191628] text-amber-300" title="Set Default"><Star className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setRenamingName(name); setNewProfileName(name); }} className="p-1.5 rounded-lg bg-[#191628] text-slate-300" title="Rename"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleExportProfile(name)} className="p-1.5 rounded-lg bg-[#191628] text-cyan-300" title="Export JSON"><FileJson className="w-3.5 h-3.5" /></button>
                    {profileNames.length > 1 && (
                      <button onClick={() => handleDeleteProfile(name)} className="p-1.5 rounded-lg bg-rose-950/60 text-rose-300" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: VORTEX DEBUG */}
      {subTab === 'debug' && (
        <div className="bg-[#12101E]/90 border border-purple-500/25 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-pink-400 uppercase tracking-wider">VORTEX Debug Diagnostics</h3>
            <button onClick={refreshAll} className="text-xs font-bold text-purple-300 hover:text-white flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              Refresh
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-[#0a0912]">Minecraft Version: <span className="text-white">{debugInfo?.minecraftVersion}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912]">Fabric Loader: <span className="text-white">{debugInfo?.fabricLoaderVersion}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912]">Fabric API: <span className="text-white">{debugInfo?.fabricApiVersion}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912]">VORTEX Mod Version: <span className="text-white">{debugInfo?.vortexModVersion}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912]">Modules Active: <span className="text-emerald-400">{debugInfo?.activeModules} / {debugInfo?.installedModules}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912]">Compatibility: <span className="text-emerald-400">{debugInfo?.compatibilityStatus}</span></div>
            <div className="p-2.5 rounded-xl bg-[#0a0912] md:col-span-2 truncate">Config Path: <span className="text-purple-300">{debugInfo?.configPath}</span></div>
          </div>
          <div className="p-3 rounded-xl bg-[#08070d] border border-white/5 font-mono text-[11px] text-slate-400 max-h-36 overflow-y-auto">
            {debugInfo?.errorLogs?.length ? (
              debugInfo.errorLogs.map((l: string, idx: number) => <div key={idx} className="text-rose-300">{l}</div>)
            ) : (
              <div className="text-emerald-400">Zero VORTEX F1 errors recorded in latest.log.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
