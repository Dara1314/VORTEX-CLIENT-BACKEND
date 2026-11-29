// Safe API Bridge ensuring zero crashes even if electronAPI / vortexAPI is being loaded
export const getAPI = () => {
  if (typeof window !== 'undefined') {
    const api = (window as any).vortexAPI || (window as any).vortexApi || (window as any).electronAPI;
    if (api) return api;
  }

  // Graceful browser mock fallback for testing & preview
  return {
    windowControl: async () => {},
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
      startMicrosoftAuth: async () => ({ success: true }),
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
    },
    capes: {
      getMyCapes: async () => ([
        { id: 'cape-vortex-animated', name: 'Vortex Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAADS0lEQVR4nO2WWUhUYRiGu55xdPZVZx9nnEataLHMLU1zwTU108wUK0RxyVxyzTQVUUdLW0yM0ArKCjIMKjChhXYqiLoKyggxCLoIunnj/8XBZsaLrg4H5+I9F2fmh+97zve/37tGIQ7EatYa8lBztlOZuLHIkvejRvsAbYbXaNW/QL1uFlWauyhXT1FVqKdQ6ncT+5UXECuuhYYT5jjvLKab+y8AOk4U9inPoc3wBl2mj6jTzqBAOYpESQsihGUIE5QgWlSFFGk78pXncdj3Kop9J5AqPQmzVwL7AaRIO9BueIs+/8+o1EwjVlwHPTfabWNWXgr9+gRYkeoS0qSddHpYCyDAK4mO+ZBlHk36p4gWHVlxrJdrM78AWfI+OikJkib2AiAj3mn8gGHLDxxQjbk0ouGErwhhg89eZMp7kasYRqjgEDsBxIsbMGD+RgEkS084GsiWD1AvqNc9RLFqHJHCcrcQtgmKsUc+SP1Ay4lgH4AdokrYzXMYs/5BuqybFp+vHMH1IGAyCLhiA0atv6lBpsu63ELYJT6GbLkdW/lF7ANg5SXTu38tEGjRP6fFj68FXYWFqouo1tyD3fwVIwG/cNzwCnHiOhcA631ykCHrQZy4nn0ASLGJkmYMmOdwZx0wYQOqNNMI5KXT38hYZ8p6qU+cMn+nOcCd6xMjJFdIx4lkH4Clu5ynOIN4SSOCvTMpjHBhqSMnkJVH1iSZEmKczgAihKVIlXbAxktjJ4DlIs3eDga9AkvvSDYgV6DD+J4GIuczm3zy6QSQzcAqAFHCchpuDNwY+uVJHCYb4bINyJEPOhoM4RehVjuDduM77Jb1uAAgZ5Mkrdjok8cuAI26xzT9kZzfqH+CIcsCNUGSDLfwC/4BcFR7H62Gl3TlOQMgo098gHUT0G36BLv/F5y2zONswE8MWxbQrH/mku5IQlzMBbOIEVW7ACCmSdZhkHcGuwAQ4yv1u0Gdv0x9C7mKIYTwC10azJb3o0H3iG6BYO8st6swVlwDEzeOXQAW424YjNydK0beUMFBlPhN0gkg+d/dfwi0KFEF+3LAapYHANMFMC0PAKYLYFoeAEwXwLQ8AJgugGl5ADBdANPyAGC6AKblAcB0AUzrL0jiYTWy3xUkAAAAAElFTkSuQmCC', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAADS0lEQVR4nO2WWUhUYRiGu55xdPZVZx9nnEataLHMLU1zwTU108wUK0RxyVxyzTQVUUdLW0yM0ArKCjIMKjChhXYqiLoKyggxCLoIunnj/8XBZsaLrg4H5+I9F2fmh+97zve/37tGIQ7EatYa8lBztlOZuLHIkvejRvsAbYbXaNW/QL1uFlWauyhXT1FVqKdQ6ncT+5UXECuuhYYT5jjvLKab+y8AOk4U9inPoc3wBl2mj6jTzqBAOYpESQsihGUIE5QgWlSFFGk78pXncdj3Kop9J5AqPQmzVwL7AaRIO9BueIs+/8+o1EwjVlwHPTfabWNWXgr9+gRYkeoS0qSddHpYCyDAK4mO+ZBlHk36p4gWHVlxrJdrM78AWfI+OikJkib2AiAj3mn8gGHLDxxQjbk0ouGErwhhg89eZMp7kasYRqjgEDsBxIsbMGD+RgEkS084GsiWD1AvqNc9RLFqHJHCcrcQtgmKsUc+SP1Ay4lgH4AdokrYzXMYs/5BuqybFp+vHMH1IGAyCLhiA0atv6lBpsu63ELYJT6GbLkdW/lF7ANg5SXTu38tEGjRP6fFj68FXYWFqouo1tyD3fwVIwG/cNzwCnHiOhcA631ykCHrQZy4nn0ASLGJkmYMmOdwZx0wYQOqNNMI5KXT38hYZ8p6qU+cMn+nOcCd6xMjJFdIx4lkH4Clu5ynOIN4SSOCvTMpjHBhqSMnkJVH1iSZEmKczgAihKVIlXbAxktjJ4DlIs3eDga9AkvvSDYgV6DD+J4GIuczm3zy6QSQzcAqAFHCchpuDNwY+uVJHCYb4bINyJEPOhoM4RehVjuDduM77Jb1uAAgZ5Mkrdjok8cuAI26xzT9kZzfqH+CIcsCNUGSDLfwC/4BcFR7H62Gl3TlOQMgo098gHUT0G36BLv/F5y2zONswE8MWxbQrH/mku5IQlzMBbOIEVW7ACCmSdZhkHcGuwAQ4yv1u0Gdv0x9C7mKIYTwC10azJb3o0H3iG6BYO8st6swVlwDEzeOXQAW424YjNydK0beUMFBlPhN0gkg+d/dfwi0KFEF+3LAapYHANMFMC0PAKYLYFoeAEwXwLQ8AJgugGl5ADBdANPyAGC6AKblAcB0AUzrL0jiYTWy3xUkAAAAAElFTkSuQmCC', isEquipped: true, type: 'animated', rarity: 'Legendary' },
        { id: 'cape-galaxy', name: 'Galaxy Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAABmklEQVR4nO2UPSyDURSGG//qp4ifqqpqqyEiIiIiEREREREiCCKNtJEYLBaLwWKxGCwWi8FiMVgsFoPFYjFYLBaDxWKxHHmbVBqp9nzfHd6h903eb/xynufcez0+b1SKuR58/CWLggTL1iVUnpBwRUoilTsSq9qVePWe9Hn3pb/mQAZqD2Ww7kiG6o9l2HciIw2nMtp4JmNN5zLefCETLZcy2XqV/te0/4YOpxYQKF35hUdM4KfartPwM+23dDi1gFybR0zgZwN3dDi1gHzHHnEDP9dxT4dTC9DcecQJ/HzwgQ6nFuDkziMa+IXORzqcWoCbBw/JB78UeqLDqQWYvPZILvjlrmc6nFqA6WsPeCQbfjX8QodTC0BM4LM3jwB+rfuVDqcWkIFHTOAzmwc8woZTC/i7ecQEfiPyJpvRdzqcWsB/xx5xC5+IfdDh1AIKHXvEKfxWzycdTi1Ae+cRLXwy/kWHUwtw+uAhheC3e7/pcGoBxVwrgD0Au1YAewB2rQD2AOxaAewB2LUC2AOwawWwB2DXCmAPwO4PoAkAIFML290AAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAABmklEQVR4nO2UPSyDURSGG//qp4ifqqpqqyEiIiIiEREREREiCCKNtJEYLBaLwWKxGCwWi8FiMVgsFoPFYjFYLBaDxWKxHHmbVBqp9nzfHd6h903eb/xynufcez0+b1SKuR58/CWLggTL1iVUnpBwRUoilTsSq9qVePWe9Hn3pb/mQAZqD2Ww7kiG6o9l2HciIw2nMtp4JmNN5zLefCETLZcy2XqV/te0/4YOpxYQKF35hUdM4KfartPwM+23dDi1gFybR0zgZwN3dDi1gHzHHnEDP9dxT4dTC9DcecQJ/HzwgQ6nFuDkziMa+IXORzqcWoCbBw/JB78UeqLDqQWYvPZILvjlrmc6nFqA6WsPeCQbfjX8QodTC0BM4LM3jwB+rfuVDqcWkIFHTOAzmwc8woZTC/i7ecQEfiPyJpvRdzqcWsB/xx5xC5+IfdDh1AIKHXvEKfxWzycdTi1Ae+cRLXwy/kWHUwtw+uAhheC3e7/pcGoBxVwrgD0Au1YAewB2rQD2AOxaAewB2LUC2AOwawWwB2DXCmAPwO4PoAkAIFML290AAAAASUVORK5CYII=', isEquipped: false, type: 'static', rarity: 'Epic' },
        { id: 'cape-neon-wings', name: 'Neon Wing Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAAApElEQVR4nO3Tuw2AMBAEUXdAQkxANVRBXxREN/QAIiDhI25tWRN4g3VAdPMkUt8Ne8tL57NNy2PjOr9+V0bHZQNc8aUIdJwBcgDu0SUIdJwBVICv2FwEOs4ACsBfZA4CHWeAKEA0TkWg4wyg/ALRKQh0nAFqACgIdJwBagFEEei4MEDLMwB9AD0D0AfQMwB9AD0D0AfQMwB9AD0D0AfQMwB9AL0DXegTZbDPFNoAAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAAApElEQVR4nO3Tuw2AMBAEUXdAQkxANVRBXxREN/QAIiDhI25tWRN4g3VAdPMkUt8Ne8tL57NNy2PjOr9+V0bHZQNc8aUIdJwBcgDu0SUIdJwBVICv2FwEOs4ACsBfZA4CHWeAKEA0TkWg4wyg/ALRKQh0nAFqACgIdJwBagFEEei4MEDLMwB9AD0D0AfQMwB9AD0D0AfQMwB9AD0D0AfQMwB9AL0DXegTZbDPFNoAAAAASUVORK5CYII=', isEquipped: false, type: 'animated', rarity: 'Mythic' },
        { id: 'cape-shadow', name: 'Shadow Cape', textureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACS0lEQVR4nO3Ut3FDQQxAQcZM1AG9917e9N8UNMsKEHAGAS84BYywD/jqdLsv8cyv40+/v4zBYBXD4TpGo02Mx9uYTHYxne5jNjvEfH6MxeIUy+U5VqtLrNfX2Gxusd2+xm73Fvv9exwOH3E8fsbp9BXn83dcLj/luHQAeHBoYFhQSEA4MKjb7e8eTCyhRBJIHGFEEUSMalw6AAw8CDgEtE0CCwQrDqgwkKJcr7/3IAKKIZ4QwlXj0gEMDwdvcDBwYaCgRbFVYEEEgxVDLNchhFBCilCNSwcwNAwkfK+3eMhv1bh0ANu0fZu0eQBbd+Y27kKAXIdNuwxbhvaZuAgX5BpEcAkupxqXDmBYw8PAwcKLIY5zBgMFF0IYoYTzaUCLIIpIolXj0gEMDgUsBgQgvDBAsEKIBAcuimCuRQSBxHNJglTj0gFs1dAAMGCQwPBCiCKQWK4DEBZcBEHEEUo0Aatx6QAg0IYH9Y/sEb9V49IBbN2mbddGYXwSLsIV2DyUDftEXIsLAXYJtm/jLgncxbiSalw6AACkECCwggBBCwMGLxCgCEKBiiGYT0EU4XwG1bh0AFu2SUMbHgIGCg4SFhpeBDFEEUcksUQTT0Qxq3HpAODAoIBgQCCuQxxRxBABHhrW5QgonGBCCSRMNS4dAM7g4FD+kT3it2pcOoDN2aqNuwbD27DtuwwbhXMJrsR2bR7UxTh9V+BChHD+LqIalw7wzK8FqB6g+rUA1QNUvxageoDq1wJUD1D9WoDqAapfC1A9QPVrAaoHqH7/lnqaov3ESdsAAAAASUVORK5CYII=', previewUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACS0lEQVR4nO3Ut3FDQQxAQcZM1AG9917e9N8UNMsKEHAGAS84BYywD/jqdLsv8cyv40+/v4zBYBXD4TpGo02Mx9uYTHYxne5jNjvEfH6MxeIUy+U5VqtLrNfX2Gxusd2+xm73Fvv9exwOH3E8fsbp9BXn83dcLj/luHQAeHBoYFhQSEA4MKjb7e8eTCyhRBJIHGFEEUSMalw6AAw8CDgEtE0CCwQrDqgwkKJcr7/3IAKKIZ4QwlXj0gEMDwdvcDBwYaCgRbFVYEEEgxVDLNchhFBCilCNSwcwNAwkfK+3eMhv1bh0ANu0fZu0eQBbd+Y27kKAXIdNuwxbhvaZuAgX5BpEcAkupxqXDmBYw8PAwcKLIY5zBgMFF0IYoYTzaUCLIIpIolXj0gEMDgUsBgQgvDBAsEKIBAcuimCuRQSBxHNJglTj0gFs1dAAMGCQwPBCiCKQWK4DEBZcBEHEEUo0Aatx6QAg0IYH9Y/sEb9V49IBbN2mbddGYXwSLsIV2DyUDftEXIsLAXYJtm/jLgncxbiSalw6AACkECCwggBBCwMGLxCgCEKBiiGYT0EU4XwG1bh0AFu2SUMbHgIGCg4SFhpeBDFEEUcksUQTT0Qxq3HpAODAoIBgQCCuQxxRxBABHhrW5QgonGBCCSRMNS4dAM7g4FD+kT3it2pcOoDN2aqNuwbD27DtuwwbhXMJrsR2bR7UxTh9V+BChHD+LqIalw7wzK8FqB6g+rUA1QNUvxageoDq1wJUD1D9WoDqAapfC1A9QPVrAaoHqH7/lnqaov3ESdsAAAAASUVORK5CYII=', isEquipped: false, type: 'static', rarity: 'Rare' }
      ]),
      equip: async (capeId: string) => ({ success: true }),
      uploadCustom: async () => ({ success: false }),
    },
    store: {
      getWallet: async () => ({
        balance: 9500,
        currency: 'V-COINS',
        transactions: [],
        ownedItems: ['item-vortex-cape'],
      }),
      createPaymentOrder: async (pack: any) => ({
        success: true,
        orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
        qrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=VORTEX_DEMO',
        pack,
      }),
      confirmPayment: async () => ({ success: true, balance: 12000 }),
      purchaseItem: async () => ({ success: true, balance: 8300 }),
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
  };
};
