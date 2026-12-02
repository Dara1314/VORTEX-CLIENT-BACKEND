const fs = require('fs');
let code = fs.readFileSync('src/services/api.ts', 'utf8');

const oldVersionsSection = `    versions: {
      getMods: async () => [
        { filename: 'vortex-client-1.21.4.jar', name: 'Vortex Client Core', isEnabled: true, sizeMb: '14.50', path: '', isCore: true, category: 'Optimization' },
        { filename: 'sodium-fabric-0.5.8.jar', name: 'Sodium FPS Booster', isEnabled: true, sizeMb: '3.20', path: '', isCore: false, category: 'Optimization' },
      ],
      installMod: async () => ({ success: true, filename: 'mod.jar', sizeMb: '1.20' }),
      toggleMod: async () => ({ success: true }),
      deleteMod: async () => ({ success: true }),
      importLocalMod: async () => ({ success: true }),
      openModsFolder: async () => ({ success: true }),
      getModCounts: async () => ({ 'profile-vortex-1.21.4': 4, 'profile-vanilla-1.21.4': 0 }),
    },`;

const newVersionsSection = `    versions: {
      getAvailable: async () => ({
        success: true,
        versions: [
          { id: '1.21.4', type: 'release', isInstalled: true, requiredJava: 21, supportedLoaders: ['vanilla', 'fabric', 'forge', 'neoforge', 'quilt'], releaseTime: '2024-12-03' },
          { id: '1.21.1', type: 'release', isInstalled: true, requiredJava: 21, supportedLoaders: ['vanilla', 'fabric', 'forge', 'neoforge', 'quilt'], releaseTime: '2024-08-08' },
          { id: '1.20.4', type: 'release', isInstalled: true, requiredJava: 17, supportedLoaders: ['vanilla', 'fabric', 'forge', 'neoforge', 'quilt'], releaseTime: '2023-12-07' },
          { id: '1.20.1', type: 'release', isInstalled: false, requiredJava: 17, supportedLoaders: ['vanilla', 'fabric', 'forge', 'neoforge', 'quilt'], releaseTime: '2023-06-12' },
          { id: '1.19.4', type: 'release', isInstalled: false, requiredJava: 17, supportedLoaders: ['vanilla', 'fabric', 'forge', 'quilt'], releaseTime: '2023-03-14' },
          { id: '1.16.5', type: 'release', isInstalled: false, requiredJava: 8, supportedLoaders: ['vanilla', 'fabric', 'forge'], releaseTime: '2021-01-15' },
          { id: '1.8.9', type: 'release', isInstalled: true, requiredJava: 8, supportedLoaders: ['vanilla', 'forge'], releaseTime: '2015-12-03' }
        ]
      }),
      installVersion: async () => ({ success: true }),
      getMods: async () => [
        { filename: 'vortex-client-1.21.4.jar', name: 'Vortex Client Core', isEnabled: true, sizeMb: '14.50', path: '', isCore: true, category: 'Optimization' },
        { filename: 'sodium-fabric-0.5.8.jar', name: 'Sodium FPS Booster', isEnabled: true, sizeMb: '3.20', path: '', isCore: false, category: 'Optimization' },
      ],
      installMod: async () => ({ success: true, filename: 'mod.jar', sizeMb: '1.20' }),
      toggleMod: async () => ({ success: true }),
      deleteMod: async () => ({ success: true }),
      importLocalMod: async () => ({ success: true }),
      openModsFolder: async () => ({ success: true }),
      getModCounts: async () => ({ 'profile-vortex-1.21.4': 4, 'profile-vanilla-1.21.4': 0 }),
    },`;

if (code.includes(oldVersionsSection)) {
  code = code.replace(oldVersionsSection, newVersionsSection);
}

// Add checkConflicts, resolveDependencies, backupProfile, modpacks in fallback
const oldModsSectionEnd = `      installModrinth: async (p: any) => ({ success: true, filename: p.filename || 'mod.jar' }),
    },`;

const newModsSectionEnd = `      installModrinth: async (p: any) => ({ success: true, filename: p.filename || 'mod.jar' }),
      checkConflicts: async () => ({ success: true, conflicts: [] }),
      resolveDependencies: async () => ({ success: true, installed: [], errors: [] }),
      backupProfile: async () => ({ success: true, backupPath: '' }),
    },
    modpacks: {
      export: async () => ({ success: true, path: 'modpack.zip' }),
      import: async () => ({ success: true, profile: { id: 'prof-demo', name: 'Imported', version: '1.21.4', loader: 'fabric', ram: 4 } }),
    },`;

if (code.includes(oldModsSectionEnd)) {
  code = code.replace(oldModsSectionEnd, newModsSectionEnd);
}

fs.writeFileSync('src/services/api.ts', code, 'utf8');
console.log('Successfully updated src/services/api.ts');
