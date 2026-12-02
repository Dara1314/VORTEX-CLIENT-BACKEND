// Safe API Bridge ensuring zero crashes even if electronAPI / vortexAPI is being loaded
export const getAPI = () => {
  if (typeof window !== 'undefined') {
    const api = (window as any).vortexAPI || (window as any).vortexApi || (window as any).electronAPI;
    if (api) return api;
  }

  // Graceful browser mock fallback for testing & preview
  return {
    windowControl: async () => {},
    vortexAuth: {
      register: async (data: any) => ({ success: true, user: { id: 'usr_demo', username: data.username, email: data.email }, token: 'mock_token' }),
      login: async (data: any) => ({ success: true, user: { id: 'usr_demo', username: data.usernameOrEmail, email: 'demo@vortexclient.net' }, token: 'mock_token' }),
      logout: async () => ({ success: true }),
      getSession: async () => ({ active: true, user: { id: 'usr_admin_001', username: 'VortexAdmin', email: 'admin@vortexclient.net', coin_balance: 250000 }, token: 'mock_token' }),
      verifyEmail: async () => ({ success: true }),
      resetPassword: async () => ({ success: true }),
    },
    mcAuth: {
      getAccounts: async () => ({
        accounts: [
          {
            id: 'acc-brendan-001',
            username: 'Brendan',
            tag: 'BREND4N',
            uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf5',
            type: 'offline',
            skinUrl: 'https://mc-heads.net/skin/Brendan',
            avatarUrl: 'https://mc-heads.net/avatar/Brendan',
            isOnline: true,
            rank: 'Vortex Premium',
          }
        ],
        selectedId: 'acc-brendan-001'
      }),
      selectAccount: async () => ({ success: true }),
      addOfflineAccount: async (username: string) => ({
        success: true,
        account: {
          id: 'acc-' + Date.now(),
          username,
          tag: username.toUpperCase(),
          uuid: 'mock-uuid',
          type: 'offline',
          skinUrl: `https://mc-heads.net/skin/${username}`,
          avatarUrl: `https://mc-heads.net/avatar/${username}`,
          isOnline: true,
          rank: 'Vortex Member',
        }
      }),
      removeAccount: async () => ({ success: true }),
      startMicrosoftAuth: async () => ({
        user_code: 'DEMO-1234',
        device_code: 'mock_code',
        verification_uri: 'https://microsoft.com/link',
        expires_in: 900,
        interval: 5,
        message: 'Open https://microsoft.com/link and enter DEMO-1234',
      }),
      pollMicrosoftToken: async () => ({ success: true, pending: false }),
      validateAccount: async () => ({ success: true, details: { overallStatus: 'PREMIUM' } }),
      addPremiumAccountDirect: async () => ({ success: true }),
    },
    launch: {
      start: async () => ({ success: true }),
      kill: async () => ({ success: true }),
      getStatus: async () => ({ isRunning: false, isLaunching: false, logs: [] }),
      onProgress: () => () => {},
      onLog: () => () => {},
      onStarted: () => () => {},
      onStopped: () => () => {},
    },
    profiles: {
      getAll: async () => ([
        { id: 'profile-vortex-1.21.4', name: 'Vortex Client 1.21.4 (Recommended)', version: '1.21.4', loader: 'fabric', ram: 4, isDefault: true, lastPlayed: 'Today' },
        { id: 'profile-vanilla-1.21.4', name: 'Vanilla 1.21.4 Pure', version: '1.21.4', loader: 'vanilla', ram: 4, isDefault: false, lastPlayed: 'Yesterday' }
      ]),
      create: async (p: any) => ({ success: true, profile: { ...p, id: 'prof-' + Date.now() } }),
      update: async (p: any) => ({ success: true, profile: p }),
      delete: async () => ({ success: true }),
      duplicate: async () => ({ success: true }),
      openFolder: async () => ({ success: true }),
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
    },
    versions: {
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
    },
    fabric: {
      getGameVersions: async () => [
        { version: '1.21.4', stable: true },
        { version: '1.21.1', stable: true },
        { version: '1.20.4', stable: true },
        { version: '1.20.1', stable: true },
        { version: '1.16.5', stable: true },
      ],
      getLoaderVersions: async () => [
        { version: '0.20.1', stable: true },
        { version: '0.19.2', stable: true },
        { version: '0.18.4', stable: true },
      ],
      install: async () => ({ success: true, versionId: 'fabric-loader-0.20.1-1.21.4' }),
      checkApi: async () => ({ isInstalled: true, filename: 'fabric-api-0.119.4+1.21.4.jar', version: '0.119.4' }),
      installApi: async () => ({ success: true, filename: 'fabric-api-0.119.4+1.21.4.jar' }),
    },
    mods: {
      getInstalled: async () => [
        { filename: 'vortex-client-1.21.4.jar', name: 'Vortex Client Core', isEnabled: true, sizeMb: '14.50', path: '', isCore: true, category: 'Optimization' },
        { filename: 'sodium-fabric-0.5.8.jar', name: 'Sodium FPS Booster', isEnabled: true, sizeMb: '3.20', path: '', isCore: false, category: 'Optimization' },
        { filename: 'iris-shaders-1.7.0.jar', name: 'Iris Shaders Engine', isEnabled: true, sizeMb: '5.10', path: '', isCore: false, category: 'Visuals' },
        { filename: 'vortex-hud-editor.jar', name: 'Vortex In-Game HUD', isEnabled: true, sizeMb: '2.80', path: '', isCore: false, category: 'HUD & UI' },
      ],
      toggle: async (f: string) => ({ success: true, filename: f.endsWith('.jar') ? f + '.disabled' : f.replace('.disabled', ''), isEnabled: !f.endsWith('.jar') }),
      importLocal: async () => ({ success: true }),
      delete: async () => ({ success: true }),
      openFolder: async () => ({ success: true }),
      searchModrinth: async () => ({
        success: true,
        hits: [
          {
            id: 'AANobbMI',
            slug: 'sodium',
            title: 'Sodium',
            description: 'A high-performance rendering engine replacement for Minecraft, which greatly improves frame rates and reduces micro-stutter.',
            author: 'jellysquid3',
            iconUrl: 'https://cdn.modrinth.com/data/AANobbMI/295862f4724dc3f78df3447ad6072b2dcd3ef0c9_96.webp',
            downloads: 258050739,
            follows: 43189,
            categories: ['fabric', 'optimization'],
            versions: ['1.21.4', '1.20.1'],
            isInstalled: false,
          },
          {
            id: 'YL57xq9U',
            slug: 'iris',
            title: 'Iris Shaders',
            description: 'A modern shaders mod for Minecraft intended to be compatible with existing OptiFine shader packs.',
            author: 'coderbot',
            iconUrl: 'https://cdn.modrinth.com/data/YL57xq9U/icon.png',
            downloads: 120400192,
            follows: 28410,
            categories: ['fabric', 'visuals'],
            versions: ['1.21.4', '1.20.1'],
            isInstalled: false,
          }
        ],
        totalHits: 2,
        offset: 0,
        limit: 20
      }),
      getModrinthVersions: async () => ({ success: true, versions: [] }),
      installModrinth: async () => ({ success: true, filename: 'sodium-fabric-0.6.13+mc1.21.4.jar', sizeMb: '1.25' }),
    },
    content: {
      searchModrinth: async () => ({
        success: true,
        hits: [],
        totalHits: 0,
        offset: 0,
        limit: 24,
      }),
      install: async () => ({ success: true, filename: 'pack.zip', sizeMb: '5.20' }),
      getInstalled: async () => [],
      toggle: async (_pt: string, f: string) => ({ success: true, filename: f.endsWith('.disabled') ? f.replace('.disabled', '') : f + '.disabled', isEnabled: f.endsWith('.disabled') }),
      delete: async () => ({ success: true }),
      openFolder: async () => ({ success: true }),
      importLocal: async () => ({ success: true }),
      getVersions: async () => ({ success: true, versions: [] }),
    },
    capes: {
      getMyCapes: async () => ([
        { id: 'cape-vortex-animated', name: 'Vortex Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAADS0lEQVR4nO2WWUhUYRiGu55xdPZVZx9nnEataLHMLU1zwTU108wUK0RxyVxyzTQVUUdLW0yM0ArKCjIMKjChhXYqiLoKyggxCLoIunnj/8XBZsaLrg4H5+I9F2fmh+97zve/37tGIQ7EatYa8lBztlOZuLHIkvejRvsAbYbXaNW/QL1uFlWauyhXT1FVqKdQ6ncT+5UXECuuhYYT5jjvLKab+y8AOk4U9inPoc3wBl2mj6jTzqBAOYpESQsihGUIE5QgWlSFFGk78pXncdj3Kop9J5AqPQmzVwL7AaRIO9BueIs+/8+o1EwjVlwHPTfabWNWXgr9+gRYkeoS0qSddHpYCyDAK4mO+ZBlHk36p4gWHVlxrJdrM78AWfI+OikJkib2AiAj3mn8gGHLDxxQjbk0ouGErwhhg89eZMp7kasYRqjgEDsBxIsbMGD+RgEkS084GsiWD1AvqNc9RLFqHJHCcrcQtgmKsUc+SP1Ay4lgH4AdokrYzXMYs/5BuqybFp+vHMH1IGAyCLhiA0atv6lBpsu63ELYJT6GbLkdW/lF7ANg5SXTu38tEGjRP6fFj68FXYWFqouo1tyD3fwVIwG/cNzwCnHiOhcA631ykCHrQZy4nn0ASLGJkmYMmOdwZx0wYQOqNNMI5KXT38hYZ8p6qU+cMn+nOcCd6xMjJFdIx4lkH4Clu5ynOIN4SSOCvTMpjHBhqSMnkJVH1iSZEmKczgAihKVIlXbAxktjJ4DlIs3eDga9AkvvSDYgV6DD+J4GIuczm3zy6QSQzcAqAFHCchpuDNwY+uVJHCYb4bINyJEPOhoM4RehVjuDduM77Jb1uAAgZ5Mkrdjok8cuAI26xzT9kZzfqH+CIcsCNUGSDLfwC/4BcFR7H62Gl3TlOQMgo098gHUT0G36BLv/F5y2zONswE8MWxbQrH/mku5IQlzMBbOIEVW7ACCmSdZhkHcGuwAQ4yv1u0Gdv0x9C7mKIYTwC10azJb3o0H3iG6BYO8st6swVlwDEzeOXQAW424YjNydK0beUMFBlPhN0gkg+d/dfwi0KFEF+3LAapYHANMFMC0PAKYLYFoeAEwXwLQ8AJgugGl5ADBdANPyAGC6AKblAcB0AUzrL0jiYTWy3xUkAAAAAElFTkSuQmCC', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAADS0lEQVR4nO2WWUhUYRiGu55xdPZVZx9nnEataLHMLU1zwTU108wUK0RxyVxyzTQVUUdLW0yM0ArKCjIMKjChhXYqiLoKyggxCLoIunnj/8XBZsaLrg4H5+I9F2fmh+97zve/37tGIQ7EatYa8lBztlOZuLHIkvejRvsAbYbXaNW/QL1uFlWauyhXT1FVqKdQ6ncT+5UXECuuhYYT5jjvLKab+y8AOk4U9inPoc3wBl2mj6jTzqBAOYpESQsihGUIE5QgWlSFFGk78pXncdj3Kop9J5AqPQmzVwL7AaRIO9BueIs+/8+o1EwjVlwHPTfabWNWXgr9+gRYkeoS0qSddHpYCyDAK4mO+ZBlHk36p4gWHVlxrJdrM78AWfI+OikJkib2AiAj3mn8gGHLDxxQjbk0ouGErwhhg89eZMp7kasYRqjgEDsBxIsbMGD+RgEkS084GsiWD1AvqNc9RLFqHJHCcrcQtgmKsUc+SP1Ay4lgH4AdokrYzXMYs/5BuqybFp+vHMH1IGAyCLhiA0atv6lBpsu63ELYJT6GbLkdW/lF7ANg5SXTu38tEGjRP6fFj68FXYWFqouo1tyD3fwVIwG/cNzwCnHiOhcA631ykCHrQZy4nn0ASLGJkmYMmOdwZx0wYQOqNNMI5KXT38hYZ8p6qU+cMn+nOcCd6xMjJFdIx4lkH4Clu5ynOIN4SSOCvTMpjHBhqSMnkJVH1iSZEmKczgAihKVIlXbAxktjJ4DlIs3eDga9AkvvSDYgV6DD+J4GIuczm3zy6QSQzcAqAFHCchpuDNwY+uVJHCYb4bINyJEPOhoM4RehVjuDduM77Jb1uAAgZ5Mkrdjok8cuAI26xzT9kZzfqH+CIcsCNUGSDLfwC/4BcFR7H62Gl3TlOQMgo098gHUT0G36BLv/F5y2zONswE8MWxbQrH/mku5IQlzMBbOIEVW7ACCmSdZhkHcGuwAQ4yv1u0Gdv0x9C7mKIYTwC10azJb3o0H3iG6BYO8st6swVlwDEzeOXQAW424YjNydK0beUMFBlPhN0gkg+d/dfwi0KFEF+3LAapYHANMFMC0PAKYLYFoeAEwXwLQ8AJgugGl5ADBdANPyAGC6AKblAcB0AUzrL0jiYTWy3xUkAAAAAElFTkSuQmCC', isEquipped: true, type: 'animated', rarity: 'Legendary' },
        { id: 'cape-galaxy', name: 'Galaxy Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAABmklEQVR4nO2UPSyDURSGG//qp4ifqqpqqyEiIiIiEREREREiCCKNtJEYLBaLwWKxGCwWi8FiMVgsFoPFYjFYLBaDxWKxHHmbVBqp9nzfHd6h903eb/xynufcez0+b1SKuR58/CWLggTL1iVUnpBwRUoilTsSq9qVePWe9Hn3pb/mQAZqD2Ww7kiG6o9l2HciIw2nMtp4JmNN5zLefCETLZcy2XqV/te0/4YOpxYQKF35hUdM4KfartPwM+23dDi1gFybR0zgZwN3dDi1gHzHHnEDP9dxT4dTC9DcecQJ/HzwgQ6nFuDkziMa+IXORzqcWoCbBw/JB78UeqLDqQWYvPZILvjlrmc6nFqA6WsPeCQbfjX8QodTC0BM4LM3jwB+rfuVDqcWkIFHTOAzmwc8woZTC/i7ecQEfiPyJpvRdzqcWsB/xx5xC5+IfdDh1AIKHXvEKfxWzycdTi1Ae+cRLXwy/kWHUwtw+uAhheC3e7/pcGoBxVwrgD0Au1YAewB2rQD2AOxaAewB2LUC2AOwawWwB2DXCmAPwO4PoAkAIFML290AAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAABmklEQVR4nO2UPSyDURSGG//qp4ifqqpqqyEiIiIiEREREREiCCKNtJEYLBaLwWKxGCwWi8FiMVgsFoPFYjFYLBaDxWKxHHmbVBqp9nzfHd6h903eb/xynufcez0+b1SKuR58/CWLggTL1iVUnpBwRUoilTsSq9qVePWe9Hn3pb/mQAZqD2Ww7kiG6o9l2HciIw2nMtp4JmNN5zLefCETLZcy2XqV/te0/4YOpxYQKF35hUdM4KfartPwM+23dDi1gFybR0zgZwN3dDi1gHzHHnEDP9dxT4dTC9DcecQJ/HzwgQ6nFuDkziMa+IXORzqcWoCbBw/JB78UeqLDqQWYvPZILvjlrmc6nFqA6WsPeCQbfjX8QodTC0BM4LM3jwB+rfuVDqcWkIFHTOAzmwc8woZTC/i7ecQEfiPyJpvRdzqcWsB/xx5xC5+IfdDh1AIKHXvEKfxWzycdTi1Ae+cRLXwy/kWHUwtw+uAhheC3e7/pcGoBxVwrgD0Au1YAewB2rQD2AOxaAewB2LUC2AOwawWwB2DXCmAPwO4PoAkAIFML290AAAAASUVORK5CYII=', isEquipped: false, type: 'static', rarity: 'Epic' },
        { id: 'cape-neon-wings', name: 'Neon Wing Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAAApElEQVR4nO3Tuw2AMBAEUXdAQkxANVRBXxREN/QAIiDhI25tWRN4g3VAdPMkUt8Ne8tL57NNy2PjOr9+V0bHZQNc8aUIdJwBcgDu0SUIdJwBVICv2FwEOs4ACsBfZA4CHWeAKEA0TkWg4wyg/ALRKQh0nAFqACgIdJwBagFEEei4MEDLMwB9AD0D0AfQMwB9AD0D0AfQMwB9AD0D0AfQMwB9AL0DXegTZbDPFNoAAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAAApElEQVR4nO3Tuw2AMBAEUXdAQkxANVRBXxREN/QAIiDhI25tWRN4g3VAdPMkUt8Ne8tL57NNy2PjOr9+V0bHZQNc8aUIdJwBcgDu0SUIdJwBVICv2FwEOs4ACsBfZA4CHWeAKEA0TkWg4wyg/ALRKQh0nAFqACgIdJwBagFEEei4MEDLMwB9AD0D0AfQMwB9AD0D0AfQMwB9AD0D0AfQMwB9AL0DXegTZbDPFNoAAAAASUVORK5CYII=', isEquipped: false, type: 'animated', rarity: 'Mythic' },
        { id: 'cape-shadow', name: 'Shadow Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACS0lEQVR4nO3Ut3FDQQxAQcZM1AG9917e9N8UNMsKEHAGAS84BYywD/jqdLsv8cyv40+/v4zBYBXD4TpGo02Mx9uYTHYxne5jNjvEfH6MxeIUy+U5VqtLrNfX2Gxusd2+xm73Fvv9exwOH3E8fsbp9BXn83dcLj/luHQAeHBoYFhQSEA4MKjb7e8eTCyhRBJIHGFEEUSMalw6AAw8CDgEtE0CCwQrDqgwkKJcr7/3IAKKIZ4QwlXj0gEMDwdvcDBwYaCgRbFVYEEEgxVDLNchhFBCilCNSwcwNAwkfK+3eMhv1bh0ANu0fZu0eQBbd+Y27kKAXIdNuwxbhvaZuAgX5BpEcAkupxqXDmBYw8PAwcKLIY5zBgMFF0IYoYTzaUCLIIpIolXj0gEMDgUsBgQgvDBAsEKIBAcuimCuRQSBxHNJglTj0gFs1dAAMGCQwPBCiCKQWK4DEBZcBEHEEUo0Aatx6QAg0IYH9Y/sEb9V49IBbN2mbddGYXwSLsIV2DyUDftEXIsLAXYJtm/jLgncxbiSalw6AACkECCwggBBCwMGLxCgCEKBiiGYT0EU4XwG1bh0AFu2SUMbHgIGCg4SFhpeBDFEEUcksUQTT0Qxq3HpAODAoIBgQCCuQxxRxBABHhrW5QgonGBCCSRMNS4dAM7g4FD+kT3it2pcOoDN2aqNuwbD27DtuwwbhXMJrsR2bR7UxTh9V+BChHD+LqIalw7wzK8FqB6g+rUA1QNUvxageoDq1wJUD1D9WoDqAapfC1A9QPVrAaoHqH7/lnqaov3ESdsAAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACS0lEQVR4nO3Ut3FDQQxAQcZM1AG9917e9N8UNMsKEHAGAS84BYywD/jqdLsv8cyv40+/v4zBYBXD4TpGo02Mx9uYTHYxne5jNjvEfH6MxeIUy+U5VqtLrNfX2Gxusd2+xm73Fvv9exwOH3E8fsbp9BXn83dcLj/luHQAeHBoYFhQSEA4MKjb7e8eTCyhRBJIHGFEEUSMalw6AAw8CDgEtE0CCwQrDqgwkKJcr7/3IAKKIZ4QwlXj0gEMDwdvcDBwYaCgRbFVYEEEgxVDLNchhFBCilCNSwcwNAwkfK+3eMhv1bh0ANu0fZu0eQBbd+Y27kKAXIdNuwxbhvaZuAgX5BpEcAkupxqXDmBYw8PAwcKLIY5zBgMFF0IYoYTzaUCLIIpIolXj0gEMDgUsBgQgvDBAsEKIBAcuimCuRQSBxHNJglTj0gFs1dAAMGCQwPBCiCKQWK4DEBZcBEHEEUo0Aatx6QAg0IYH9Y/sEb9V49IBbN2mbddGYXwSLsIV2DyUDftEXIsLAXYJtm/jLgncxbiSalw6AACkECCwggBBCwMGLxCgCEKBiiGYT0EU4XwG1bh0AFu2SUMbHgIGCg4SFhpeBDFEEUcksUQTT0Qxq3HpAODAoIBgQCCuQxxRxBABHhrW5QgonGBCCSRMNS4dAM7g4FD+kT3it2pcOoDN2aqNuwbD27DtuwwbhXMJrsR2bR7UxTh9V+BChHD+LqIalw7wzK8FqB6g+rUA1QNUvxageoDq1wJUD1D9WoDqAapfC1A9QPVrAaoHqH7/lnqaov3ESdsAAAAASUVORK5CYII=', isEquipped: false, type: 'static', rarity: 'Rare' }
      ]),
      equip: async (capeId: string) => ({ success: true }),
      unequip: async () => ({ success: true }),
      uploadCustom: async () => ({ success: false }),
      deleteCustom: async () => ({ success: true }),
      getSettings: async () => ({
        enableCape: true,
        showInThirdPerson: true,
        showInFirstPerson: false,
        capeAnimation: true,
        autoRefresh: true,
      }),
      updateSettings: async (settings: any) => ({ success: true, settings }),
    },
    store: {
      getCoinPackages: async () => {
        if (window.vortexAPI?.store?.getCoinPackages) {
          return window.vortexAPI.store.getCoinPackages();
        }
        return { success: true, packages: [] };
      },
      getCategories: async () => [
        { id: 'cat_featured', slug: 'featured', name: 'Featured', icon: 'Sparkles', display_order: 0 },
        { id: 'cat_capes', slug: 'capes', name: 'Capes', icon: 'Shield', display_order: 1 },
        { id: 'cat_pets', slug: 'pets', name: 'Pets', icon: 'Heart', display_order: 2 },
        { id: 'cat_cosmetics', slug: 'cosmetics', name: 'Cosmetics', icon: 'Palette', display_order: 3 },
        { id: 'cat_particles', slug: 'particles', name: 'Particles', icon: 'Zap', display_order: 4 },
        { id: 'cat_names', slug: 'names', name: 'Name Effects', icon: 'Type', display_order: 5 },
        { id: 'cat_bundles', slug: 'bundles', name: 'Bundles', icon: 'Package', display_order: 6 },
        { id: 'cat_premium', slug: 'premium', name: 'Premium', icon: 'Crown', display_order: 7 },
      ],
      getProducts: async (filters?: any) => ({
        products: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 1,
        categories: []
      }),
      getProductById: async (data: { id: string; userId?: string }) => null,
      purchaseProduct: async (data: { productId: string; userId?: string; idempotencyKey?: string }) => ({ success: true, newBalance: 10000 }),
      getInventory: async (data?: { userId?: string; category?: string }) => [],
      equipItem: async (data: { userId?: string; itemId: string }) => ({ success: true }),
      unequipItem: async (data: { userId?: string; itemId: string }) => ({ success: true }),
      getPurchases: async (userId?: string) => [],
      getWallet: async () => ({
        balance: 9500,
        currency: 'V-COINS',
        transactions: [],
        ownedItems: ['prod_cape_vortex_dragon'],
      }),
      createPaymentOrder: async (pack: any) => ({
        success: true,
        orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
        qrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=VORTEX_DEMO',
        checkoutUrl: 'https://cutluy.com',
        pack,
      }),
      checkPaymentStatus: async (_orderId: string) => ({ success: true, status: 'pending' }),
      confirmPayment: async () => ({ success: false, status: 'pending' }),
      reconcilePayments: async () => ({ success: true, reconciled: 0 }),
      getPaymentUsage: async () => ({ plan: 'free', limit: 50, used: 0, remaining: 50 }),
      getPaymentHistory: async () => [],
      cancelPaymentOrder: async () => ({ success: true }),
      openCheckoutUrl: async (url: string) => { window.open(url, '_blank'); return { success: true }; },
      purchaseItem: async () => ({ success: true, balance: 8300 }),
    },
    adminStore: {
      getProducts: async () => [],
      createProduct: async (data: any) => ({ success: true }),
      updateProduct: async (data: any) => ({ success: true }),
      deleteProduct: async (id: string) => ({ success: true }),
      getPurchases: async () => [],
      refundPurchase: async (data: any) => ({ success: true }),
    },
    servers: {
      getAll: async () => [
        { id: 'srv-1', name: 'Vortex Network', ip: 'mc.vortexclient.net', isFavorite: true, banner: 'vortex' },
        { id: 'srv-2', name: 'Hypixel Network', ip: 'mc.hypixel.net', isFavorite: true, banner: 'hypixel' },
      ],
      add: async () => ({ success: true }),
      edit: async () => ({ success: true }),
      delete: async () => ({ success: true }),
      toggleFavorite: async () => ({ success: true }),
      copyIp: async () => ({ success: true }),
      ping: async () => ({ online: true, latency: 28, players: { online: 12840, max: 25000 }, motd: 'Vortex Verified' }),
      getModrinthOnline: async () => ([
        { id: 'srv-donut', name: 'DonutSMP', ip: 'donutsmp.net', port: 25565, summary: 'The Hardcore SMP Minecraft Server where you try to become the best player.', iconUrl: 'https://cdn.modrinth.com/data/nuPdyMgK/dd517f0c1e8451fa0aae3a3c8a69cd2d118e4c99_96.webp', playersOnline: 25809, playersMax: 50000, pingMs: 24, version: '1.21.4', categories: ['SMP', 'Hardcore'], verified: true, isOnline: true },
        { id: 'srv-cobble', name: 'Cobblemon.gg', ip: 'Cobblemon.gg', port: 25565, summary: 'Ultimate Pokemon Experience in Minecraft with custom Cobblemon adventures.', iconUrl: 'https://cdn.modrinth.com/data/vB762HDi/c4866cd723b1111b72ee18523df3eb14f2ee07d2_96.webp', playersOnline: 3410, playersMax: 10000, pingMs: 38, version: '1.21.4', categories: ['Cobblemon', 'Adventure'], verified: true, isOnline: true },
        { id: 'srv-pvpclub', name: 'PvP Club', ip: 'mcpvp.club', port: 25565, summary: 'The premier practice server for modern Minecraft 1.9+ PvP mechanics.', iconUrl: 'https://cdn.modrinth.com/data/wsJzdvDA/bb11310d488108c622fb0cfb45193cf8438ed274_96.webp', playersOnline: 7185, playersMax: 15000, pingMs: 19, version: '1.21.4', categories: ['PvP', 'Practice'], verified: true, isOnline: true },
      ]),
      addFromModrinth: async (s: any) => ({ success: true, server: s }),
    },
    screenshots: {
      getAll: async () => [],
      copy: async () => ({ success: true }),
      delete: async () => ({ success: true }),
      openFolder: async () => ({ success: true }),
    },
    settings: {
      getAll: async () => ({
        ram: 4,
        maxRam: 16,
        javaPath: 'C:\\Program Files\\Amazon Corretto\\jdk21.0.13_1\\bin\\javaw.exe',
        resolution: { width: 1920, height: 1080, fullscreen: false },
        closeLauncherOnStart: false,
        keepLogsOpen: true,
        autoCheckUpdates: true,
        gameDirectory: '',
      }),
      update: async () => ({ success: true }),
      browseJava: async () => ({ success: true, path: '' }),
      browseGameDir: async () => ({ success: true, path: '' }),
      resetData: async () => ({ success: true }),
      getSystemInfo: async () => ({ os: 'Windows 11', totalRamGB: 16, freeRamGB: 8, cpus: 8, cpuModel: 'CPU', javaDetected: 'JDK 21' }),
    },
    vortexMod: {
      getStatus: async () => ({
        gameDir: '',
        minecraftVersion: '1.21.4',
        minecraftInstalled: true,
        fabricInstalled: true,
        fabricLoaderVersion: '0.20.1',
        fabricApiInstalled: true,
        fabricApiVersion: '0.119.4+1.21.4',
        vortexModInstalled: true,
        vortexModStatus: 'INSTALLED',
        installedModVersion: '1.0.0',
        bundledModVersion: '1.0.0',
        missingDependencies: [],
        configDir: '.minecraft/config/vortex',
      }),
      install: async () => ({ success: true, message: 'Installed VORTEX F1 Mod' }),
      update: async () => ({ success: true, message: 'Updated VORTEX F1 Mod' }),
      repair: async () => ({ success: true, message: 'Repaired VORTEX F1 Mod' }),
      remove: async (_g: any, confirmed: boolean) => ({ success: confirmed }),
      getConfigBundle: async () => ({ config: { menuKeyCode: 290, menuKeyName: 'F1' }, modules: { modules: {} }, hud: { widgets: {} }, profiles: { activeProfile: 'Default', defaultProfile: 'Default', profiles: {} } }),
      saveConfigBundle: async () => ({ success: true }),
      resetConfigs: async () => ({ success: true }),
      getDebug: async () => ({ minecraftVersion: '1.21.4', fabricLoaderVersion: '0.20.1', fabricApiVersion: '0.119.4+1.21.4', vortexModVersion: '1.0.0', installedModules: 21, activeModules: 10, compatibilityStatus: 'COMPATIBLE & READY', errorLogs: [] }),
      exportProfileJson: async () => ({ success: true }),
      importProfileJson: async () => ({ success: false }),
      openConfigFolder: async () => ({ success: true }),
    },
  };
};
