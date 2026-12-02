const fs = require('fs');
let code = fs.readFileSync('src/store/useLauncherStore.ts', 'utf8');

// Update loadMods in interface and state to accept optional profileId
const oldInterface = `  // Mods & Modrinth
  mods: ModItem[];
  modrinthMods: ModrinthMod[];
  isSearchingModrinth: boolean;
  installingModId: string | null;
  loadMods: () => Promise<void>;
  toggleMod: (filename: string) => Promise<void>;
  importMod: () => Promise<void>;
  deleteMod: (filename: string) => Promise<void>;
  openModsFolder: () => Promise<void>;
  searchModrinth: (params?: { query?: string; loader?: string; version?: string; category?: string; index?: string }) => Promise<void>;
  installModrinthMod: (mod: ModrinthMod, loader?: string, gameVersion?: string) => Promise<boolean>;`;

const newInterface = `  // Mods & Modrinth
  mods: ModItem[];
  modrinthMods: ModrinthMod[];
  isSearchingModrinth: boolean;
  installingModId: string | null;
  loadMods: (profileId?: string) => Promise<void>;
  toggleMod: (filename: string, profileId?: string) => Promise<void>;
  importMod: (profileId?: string) => Promise<void>;
  deleteMod: (filename: string, profileId?: string) => Promise<void>;
  openModsFolder: (profileId?: string) => Promise<void>;
  searchModrinth: (params?: { query?: string; loader?: string; version?: string; category?: string; index?: string }) => Promise<void>;
  installModrinthMod: (mod: ModrinthMod, loader?: string, gameVersion?: string, profileId?: string) => Promise<boolean>;
  checkConflicts: (profileId?: string) => Promise<any[]>;
  resolveDependencies: (projectId: string, profileId?: string) => Promise<boolean>;
  backupProfileMods: (profileId?: string) => Promise<string | null>;
  exportModpack: (profileId?: string) => Promise<string | null>;
  importModpack: () => Promise<boolean>;`;

if (code.includes(oldInterface)) {
  code = code.replace(oldInterface, newInterface);
}

// Update launchGame to pass profileId, gameDir, safeMode, jvmArguments
const oldLaunchGame = `    const options = {
      version: selectedProfile.version,
      loader: selectedProfile.loader,
      ram: selectedProfile.ram || settings?.ram || 4,
      javaPath: settings?.javaPath,
      account: {
        username: selectedAccount.username,
        uuid: selectedAccount.uuid,
        type: selectedAccount.type,
      },
      server: serverOverride,
      equippedCapeUrl: equippedCape?.textureUrl,
    };`;

const newLaunchGame = `    const options = {
      version: selectedProfile.version,
      loader: selectedProfile.loader,
      loaderVersion: selectedProfile.loaderVersion,
      ram: selectedProfile.ram || settings?.ram || 4,
      javaPath: selectedProfile.javaPath || settings?.javaPath,
      jvmArguments: selectedProfile.jvmArguments || settings?.jvmArguments,
      gameDir: selectedProfile.gameDir,
      profileId: selectedProfile.id,
      safeMode: selectedProfile.safeMode,
      account: {
        username: selectedAccount.username,
        uuid: selectedAccount.uuid,
        type: selectedAccount.type,
      },
      server: serverOverride,
      equippedCapeUrl: equippedCape?.textureUrl,
    };`;

if (code.includes(oldLaunchGame)) {
  code = code.replace(oldLaunchGame, newLaunchGame);
}

// Update mod implementations
const oldModsImpl = `  // Mods & Modrinth
  mods: [],
  modrinthMods: [],
  isSearchingModrinth: false,
  installingModId: null,
  loadMods: async () => {
    const api = getAPI();
    const mods = await api.mods.getInstalled();
    set({ mods });
  },
  toggleMod: async (filename) => {
    const api = getAPI();
    const res = await api.mods.toggle(filename);
    if (res.success) {
      await get().loadMods();
      get().addToast('info', 'Mod Updated', \`\${filename} is now \${res.isEnabled ? 'Enabled' : 'Disabled'}.\`);
    }
  },
  importMod: async () => {
    const api = getAPI();
    const res = await api.mods.importLocal();
    if (res.success && res.imported?.length) {
      await get().loadMods();
      get().addToast('success', 'Mods Imported', \`Added \${res.imported.length} mod(s) to game folder.\`);
    }
  },
  deleteMod: async (filename) => {
    const api = getAPI();
    const res = await api.mods.delete(filename);
    if (res.success) {
      await get().loadMods();
      get().addToast('info', 'Mod Deleted', \`Deleted \${filename}\`);
    }
  },
  openModsFolder: async () => {
    const api = getAPI();
    await api.mods.openFolder();
  },
  searchModrinth: async (params = {}) => {
    set({ isSearchingModrinth: true });
    try {
      const api = getAPI();
      const res = await api.mods.searchModrinth?.(params);
      if (res?.success) {
        set({ modrinthMods: res.hits || [] });
      }
    } catch (e: any) {
      console.error('Failed to search Modrinth:', e);
    } finally {
      set({ isSearchingModrinth: false });
    }
  },
  installModrinthMod: async (mod, loader = 'fabric', gameVersion = '1.21.4') => {
    set({ installingModId: mod.id });
    try {
      const api = getAPI();
      const res = await api.mods.installModrinth?.({
        projectId: mod.id,
        title: mod.title,
        slug: mod.slug,
        iconUrl: mod.iconUrl,
        author: mod.author,
        category: mod.categories?.[0] || 'Optimization',
        loader,
        gameVersion,
      });
      if (res?.success) {
        get().addToast('success', 'Mod Installed', \`Downloaded \${res.filename} (\${res.sizeMb} MB) directly into your game mods folder.\`);
        await get().loadMods();
        // Update local modrinth hit to installed
        set((state) => ({
          modrinthMods: state.modrinthMods.map((m) =>
            m.id === mod.id ? { ...m, isInstalled: true, installedFilename: res.filename } : m
          ),
        }));
        return true;
      } else {
        get().addToast('error', 'Installation Failed', res?.error || 'Could not download mod from Modrinth.');
        return false;
      }
    } catch (e: any) {
      get().addToast('error', 'Installation Error', e.message);
      return false;
    } finally {
      set({ installingModId: null });
    }
  },`;

const newModsImpl = `  // Mods & Modrinth
  mods: [],
  modrinthMods: [],
  isSearchingModrinth: false,
  installingModId: null,
  loadMods: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const mods = await api.mods.getInstalled(profId);
    set({ mods });
    await get().loadProfileModCounts();
  },
  toggleMod: async (filename, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.toggle({ filename, profileId: profId });
    if (res.success) {
      await get().loadMods(profId);
      get().addToast('info', 'Mod Updated', \`\${filename} is now \${res.isEnabled ? 'Enabled' : 'Disabled'}.\`);
    }
  },
  importMod: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.importLocal(profId);
    if (res.success && res.imported?.length) {
      await get().loadMods(profId);
      get().addToast('success', 'Mods Imported', \`Added \${res.imported.length} mod(s) to profile folder.\`);
    }
  },
  deleteMod: async (filename, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    const res = await api.mods.delete({ filename, profileId: profId });
    if (res.success) {
      await get().loadMods(profId);
      get().addToast('info', 'Mod Deleted', \`Deleted \${filename}\`);
    }
  },
  openModsFolder: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    const api = getAPI();
    await api.mods.openFolder(profId);
  },
  searchModrinth: async (params = {}) => {
    set({ isSearchingModrinth: true });
    try {
      const api = getAPI();
      const res = await api.mods.searchModrinth?.(params);
      if (res?.success) {
        set({ modrinthMods: res.hits || [] });
      }
    } catch (e: any) {
      console.error('Failed to search Modrinth:', e);
    } finally {
      set({ isSearchingModrinth: false });
    }
  },
  installModrinthMod: async (mod, loader = 'fabric', gameVersion = '1.21.4', profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    set({ installingModId: mod.id });
    try {
      const api = getAPI();
      const res = await api.mods.installModrinth?.({
        projectId: mod.id,
        profileId: profId,
        title: mod.title,
        slug: mod.slug,
        iconUrl: mod.iconUrl,
        author: mod.author,
        category: mod.categories?.[0] || 'Optimization',
        loader,
        gameVersion,
      });
      if (res?.success) {
        get().addToast('success', 'Mod Installed', \`Downloaded \${res.filename} (\${res.sizeMb} MB) directly into your profile mods folder.\`);
        await get().loadMods(profId);
        // Automatically check and resolve dependencies if available
        await get().resolveDependencies(mod.id, profId);
        // Update local modrinth hit to installed
        set((state) => ({
          modrinthMods: state.modrinthMods.map((m) =>
            m.id === mod.id ? { ...m, isInstalled: true, installedFilename: res.filename } : m
          ),
        }));
        return true;
      } else {
        get().addToast('error', 'Installation Failed', res?.error || 'Could not download mod from Modrinth.');
        return false;
      }
    } catch (e: any) {
      get().addToast('error', 'Installation Error', e.message);
      return false;
    } finally {
      set({ installingModId: null });
    }
  },
  checkConflicts: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return [];
    const api = getAPI();
    const res = await api.mods.checkConflicts?.(profId);
    return res?.conflicts || [];
  },
  resolveDependencies: async (projectId, profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return false;
    const api = getAPI();
    const res = await api.mods.resolveDependencies?.({ profileId: profId, projectId });
    if (res?.success && res.installed?.length) {
      get().addToast('success', 'Dependencies Installed', \`Installed \${res.installed.length} required dependency: \${res.installed.join(', ')}\`);
      await get().loadMods(profId);
      return true;
    }
    return false;
  },
  backupProfileMods: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return null;
    const api = getAPI();
    const res = await api.mods.backupProfile?.(profId);
    if (res?.success) {
      get().addToast('success', 'Backup Created', 'Saved profile mods snapshot.');
      return res.backupPath;
    }
    return null;
  },
  exportModpack: async (profileId) => {
    const profId = profileId || get().selectedProfile?.id;
    if (!profId) return null;
    const api = getAPI();
    const res = await api.modpacks?.export(profId);
    if (res?.success) {
      get().addToast('success', 'Modpack Exported', \`Saved modpack archive to \${res.path}\`);
      return res.path;
    }
    return null;
  },
  importModpack: async () => {
    const api = getAPI();
    const res = await api.modpacks?.import();
    if (res?.success && res.profile) {
      await get().loadProfiles();
      get().setSelectedProfile(res.profile);
      get().addToast('success', 'Modpack Imported', \`Created new profile: \${res.profile.name}\`);
      return true;
    }
    return false;
  },`;

if (code.includes(oldModsImpl)) {
  code = code.replace(oldModsImpl, newModsImpl);
}

fs.writeFileSync('src/store/useLauncherStore.ts', code, 'utf8');
console.log('Successfully updated src/store/useLauncherStore.ts');
