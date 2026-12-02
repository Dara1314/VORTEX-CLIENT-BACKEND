const fs = require('fs');
let code = fs.readFileSync('src/pages/ModManagerPage.tsx', 'utf8');

// Update imports
if (!code.includes('Archive')) {
  code = code.replace(
    'Globe,',
    'Globe,\n  Archive,\n  ShieldAlert,\n  Upload,'
  );
}

// Update useLauncherStore destructuring
const oldDestructure = `  const {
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
  } = useLauncherStore();`;

const newDestructure = `  const {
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
  } = useLauncherStore();`;

if (code.includes(oldDestructure)) {
  code = code.replace(oldDestructure, newDestructure);
}

// Add Profile Selector dropdown in Top Header
const oldFolderControls = `        {/* Global Action Buttons & Folder Controls */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={openModsFolder}
            className="flex items-center gap-2 bg-[#161329] hover:bg-purple-900/40 border border-purple-500/30 text-purple-200 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all shadow-sm"
            title="Open real local mods folder on disk"
          >
            <Folder className="w-4 h-4 text-purple-400" />
            <span>Open Mods Folder</span>
          </button>

          <button
            onClick={importMod}
            className="flex items-center gap-2 bg-[#1c1833] hover:bg-purple-800/40 border border-purple-500/40 text-purple-200 hover:text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all"
            title="Import custom local .jar file"
          >
            <Plus className="w-4 h-4 text-pink-400" />
            <span>Import .jar</span>
          </button>
        </div>`;

const newFolderControls = `        {/* Global Action Buttons & Folder Controls */}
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
        </div>`;

if (code.includes(oldFolderControls)) {
  code = code.replace(oldFolderControls, newFolderControls);
}

fs.writeFileSync('src/pages/ModManagerPage.tsx', code, 'utf8');
console.log('Successfully updated src/pages/ModManagerPage.tsx');
