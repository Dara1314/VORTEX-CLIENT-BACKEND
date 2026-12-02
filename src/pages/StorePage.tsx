import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { SkinViewer3D } from '../components/SkinViewer3D';
import {
  Sparkles,
  Coins,
  Check,
  Search,
  Crown,
  Heart,
  Palette,
  Package,
  Shield,
  Tag,
  Loader2,
  Eye,
  Zap,
  XCircle,
} from 'lucide-react';

export const StorePage: React.FC = () => {
  const {
    vCoins,
    wallet,
    inventory,
    equippedPet,
    buyStoreItem,
    equipCape,
    unequipCape,
    equipStoreItem,
    unequipStoreItem,
    equippedCape,
    addToast,
    loadWallet,
    selectedAccount,
  } = useLauncherStore();

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string>('featured');
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  // Cape 3D Preview State
  const [previewCape, setPreviewCape] = useState<any | null>(null);

  // Admin Dashboard State
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');
  const [newCapeName, setNewCapeName] = useState('');
  const [newCapePrice, setNewCapePrice] = useState('25000');
  const [newCapeRarity, setNewCapeRarity] = useState('Mythic');
  const [newCapeDesc, setNewCapeDesc] = useState('');
  const [adminCapes, setAdminCapes] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('vortex_admin_capes') || '[]'); } catch { return []; }
  });
  const [newCapeImg, setNewCapeImg] = useState('');

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser.trim().toLowerCase() === 'admin' && adminPass === 'vortex2026') {
      setAdminLoggedIn(true);
      setAdminError('');
    } else {
      setAdminError('Invalid admin credentials (use admin / vortex2026)');
    }
  };

  const handleAdminAddCape = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCapeName.trim() || !newCapeImg) return;
    const slug = newCapeName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const capeItem = {
      id: `prod_cape_admin_${slug}_${Date.now()}`,
      capeId: `cape_${slug}`,
      name: newCapeName.trim(),
      category: 'capes',
      priceCoins: Math.max(0, parseInt(newCapePrice, 10) || 25000),
      rarity: newCapeRarity,
      badge: 'ADMIN ADDED',
      textureUrl: newCapeImg,
      imageUrl: newCapeImg,
      description: newCapeDesc.trim() || 'Custom Admin-uploaded VORTEX cape.',
      features: ['Admin Uploaded', 'HD Cape Texture', 'Multiplayer Sync'],
    };
    const saved = [capeItem, ...adminCapes];
    localStorage.setItem('vortex_admin_capes', JSON.stringify(saved));
    setAdminCapes(saved);
    addToast(`Added "${capeItem.name}" to Store!`, 'success');
    setNewCapeName('');
    setNewCapeDesc('');
    setNewCapeImg('');
    setAdminOpen(false);
  };

  const categories = [
    { id: 'all', label: 'All Items', icon: Sparkles },
    { id: 'capes', label: 'Capes', icon: Shield },
    { id: 'animated_capes', label: 'Animated Capes', icon: Zap },
    { id: 'cosmetics', label: 'Cosmetics', icon: Palette },
    { id: 'pets', label: 'Pets', icon: Heart },
    { id: 'particles', label: 'Particles', icon: Zap },
    { id: 'names', label: 'Name Effects', icon: Tag },
    { id: 'bundles', label: 'Bundles', icon: Package },
    { id: 'premium', label: 'VIP & Ranks', icon: Crown },
  ];

  const rarityOptions = [
    { id: 'all', label: 'All' },
    { id: 'Common', label: 'Common' },
    { id: 'Rare', label: 'Rare' },
    { id: 'Epic', label: 'Epic' },
    { id: 'Legendary', label: 'Legendary' },
    { id: 'Mythic', label: 'Mythic' },
  ];

  useEffect(() => {
    loadProducts();
    loadWallet();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const api = getAPI();
      const res = await api.store.getProducts?.({ limit: 100 });
      if (res && res.products && res.products.length > 0) {
        setProducts(res.products);
        // Default preview cape
        const defaultCape = res.products.find((p: any) => p.category === 'capes' || p.capeId);
        if (defaultCape && !previewCape) {
          setPreviewCape(defaultCape);
        }
      } else {
        const fallback = getDefaultStoreCatalog();
        setProducts(fallback);
        if (!previewCape) setPreviewCape(fallback[0]);
      }
    } catch {
      const fallback = getDefaultStoreCatalog();
      setProducts(fallback);
      if (!previewCape) setPreviewCape(fallback[0]);
    } finally {
      setLoading(false);
    }
  };

  const getDefaultStoreCatalog = () => [
    {
      id: 'prod_cape_ender_portal_dragon',
      capeId: 'cape_ender_portal_dragon',
      name: 'Ender Portal Dragon Cape',
      category: 'capes',
      priceCoins: 45000,
      rarity: 'Mythic',
      badge: 'NEW MYTHIC',
      textureUrl: './capes/textures/cape_ender_portal_dragon.png',
      description: 'Crimson End dimension cape crowned by an Eye of Ender floating above a crying-obsidian portal and the Ender Dragon.',
      features: ['3D Ender Portal Design', 'Eye of Ender Emblem', 'OptiFine & Fabric Visible'],
    },
    {
      id: 'prod_cape_paladin_cross',
      capeId: 'cape_paladin_cross',
      name: 'Paladin Sovereign Cross Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Mythic',
      badge: 'SOVEREIGN',
      textureUrl: './capes/textures/cape_paladin_cross.png',
      description: 'Royal gold & sapphire knight cape featuring a sacred metallic silver cross inset with a dark obsidian gem.',
      features: ['Royal Gold & Azure Pattern', 'Silver Obsidian Cross Emblem', 'Multiplayer Synchronized'],
    },
    {
      id: 'prod_cape_cherry_blossom',
      capeId: 'cape_cherry_blossom',
      name: 'Cherry Blossom Cape',
      category: 'capes',
      priceCoins: 5000,
      rarity: 'Legendary',
      badge: 'CHERRY GROVE',
      textureUrl: './capes/textures/cape_cherry_blossom.png',
      description: 'Official Cherry Grove Edition cape with gently drifting pink sakura petals and floral shimmer.',
      features: ['Animated Petal Physics', 'Soft Pink Ambient Aura', 'OptiFine & Fabric Visible'],
    },
    {
      id: 'prod_cape_jing_hoy',
      capeId: 'cape_jing_hoy',
      name: 'Jing Hoy Golden Dragon Cape',
      category: 'capes',
      priceCoins: 35000,
      rarity: 'Mythic',
      badge: 'EXCLUSIVE',
      textureUrl: './capes/textures/cape_jing_hoy.png',
      description: 'Legendary imperial dragon cape adorned with glittering gold filigree, swirling green clouds, and cyan typography.',
      features: ['Multiplayer Synchronized', 'Dynamic Cape Physics', 'OptiFine & Fabric Visible'],
    },
    {
      id: 'prod_cape_vortex_dragon',
      capeId: 'cape_vortex_founder',
      name: 'Vortex Swirl Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Legendary',
      badge: 'FEATURED',
      textureUrl: './capes/textures/cape_vortex_founder.png',
      description: 'Official pulsing obsidian vortex cape with swirling violet aura. Emits glowing cosmic light in game.',
      features: ['Glowing Cosmic Swirl', 'Animated Particle Aura', 'Server-Wide Visibility'],
    },
    {
      id: 'prod_cape_galaxy_void',
      capeId: 'cape_vortex_portal',
      name: 'Galaxy Void Cape',
      category: 'capes',
      priceCoins: 15000,
      rarity: 'Epic',
      badge: 'POPULAR',
      textureUrl: './capes/textures/cape_vortex_portal.png',
      description: 'Deep cosmic starfield woven with drifting magenta nebula clouds and sparkling stardust.',
      features: ['HD Nebula Texture', 'Starlight Shimmer', 'Universal Compatibility'],
    },
    {
      id: 'prod_cape_inferno',
      capeId: 'cape_inferno_crown',
      name: 'Inferno Crown Cape',
      category: 'capes',
      priceCoins: 35000,
      rarity: 'Mythic',
      badge: 'FLAME AURA',
      textureUrl: './capes/textures/cape_inferno_crown.png',
      description: 'Blazing underworld sovereign cape crowned with licking embers and smoky shadows.',
      features: ['Fire Particle Drift', 'Obsidian Fabric', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_cambodia_2026',
      capeId: 'cape_cambodia_2026',
      name: 'Cambodia 2026 Angkor Cape',
      category: 'capes',
      priceCoins: 45000,
      rarity: 'Mythic',
      badge: 'LIMITED 2026',
      textureUrl: './capes/textures/cape_cambodia_2026.png',
      description: 'Exclusive 2026 Cambodia heritage cape featuring golden Angkor Wat, celestial dragon, and traditional Khmer border patterns.',
      features: ['Custom 2026 Edition', 'Golden Dragon Art', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_cambodia_royal',
      capeId: 'cape_cambodia_royal',
      name: 'Cambodia 2026 Royal Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'HERITAGE',
      textureUrl: './capes/textures/cape_cambodia_royal.png',
      description: 'Royal 2026 Cambodia pixel-art cape with Angkor Wat temple, golden dragon, and sakura blossom.',
      features: ['Pixel Art Design', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_nightmare_skull',
      capeId: 'cape_nightmare_skull',
      name: 'Nightmare Demon Skull Cape',
      category: 'capes',
      priceCoins: 50000,
      rarity: 'Mythic',
      badge: 'DARK AURA',
      textureUrl: './capes/textures/cape_nightmare_skull.png',
      description: 'Menacing Nightmare cape with glowing crimson-purple horned skull and bat wings.',
      features: ['Dark Demon Art', 'Glowing Eyes', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_vtb_cyber',
      capeId: 'cape_vtb_cyber',
      name: 'VTB Cyber Skull Cape',
      category: 'capes',
      priceCoins: 50000,
      rarity: 'Mythic',
      badge: 'CYBER',
      textureUrl: './capes/textures/cape_vtb_cyber.png',
      description: 'High-voltage VTB cybernetic winged skull cape with neon cyan-purple lightning circuits.',
      features: ['Cyber Neon Art', 'Electric Glow', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_vortex_winged_crown',
      capeId: 'cape_vortex_winged_crown',
      name: 'VORTEX Winged Crown Cape',
      category: 'capes',
      priceCoins: 60000,
      rarity: 'Mythic',
      badge: 'ROYAL VORTEX',
      textureUrl: './capes/textures/cape_vortex_winged_crown.png',
      description: 'Pixel-art purple winged VORTEX emblem topped with a golden royal crown.',
      features: ['Royal Crown Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_ocean_gold',
      capeId: 'cape_ocean_gold',
      name: 'Ocean Gold Sovereign Cape',
      category: 'capes',
      priceCoins: 35000,
      rarity: 'Legendary',
      badge: 'SOVEREIGN',
      textureUrl: './capes/textures/cape_ocean_gold.png',
      description: 'Deep ocean blue and gold pixel-art sovereign cape with cyan runes.',
      features: ['Pixel Art Design', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_crimson_dragon',
      capeId: 'cape_crimson_dragon',
      name: 'Crimson Dragon Eyes Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'DRAGON',
      textureUrl: './capes/textures/cape_crimson_dragon.png',
      description: 'Fierce black dragon silhouette with glowing crimson eyes over molten flames.',
      features: ['Dragon Art', 'Flame Backdrop', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_solar_dragon',
      capeId: 'cape_solar_dragon',
      name: 'Solar Dragon Flame Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'SOLAR',
      textureUrl: './capes/textures/cape_solar_dragon.png',
      description: 'Golden-eyed obsidian dragon surrounded by blazing solar fire.',
      features: ['Solar Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_frost_dragon',
      capeId: 'cape_frost_dragon',
      name: 'Frost Dragon Ice Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'FROST',
      textureUrl: './capes/textures/cape_frost_dragon.png',
      description: 'Icy-blue glowing dragon eyes emerging from glacial sapphire flames.',
      features: ['Frost Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_crimson_royal',
      capeId: 'cape_crimson_royal',
      name: 'Crimson Royal Gold Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'CLASSIC',
      textureUrl: './capes/textures/cape_crimson_royal.png',
      description: 'Classic crimson royal cape with obsidian-gold trim.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_inferno_dragon',
      capeId: 'cape_inferno_dragon',
      name: 'Inferno Dragon Blaze Cape',
      category: 'capes',
      priceCoins: 45000,
      rarity: 'Mythic',
      badge: 'INFERNO',
      textureUrl: './capes/textures/cape_inferno_dragon.png',
      description: 'Blazing inferno dragon cape with golden eyes and molten lava border.',
      features: ['Inferno Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_mig_gold',
      capeId: 'cape_mig_gold',
      name: 'Migrator Gold Cape',
      category: 'capes',
      priceCoins: 20000,
      rarity: 'Rare',
      badge: 'CLASSIC',
      textureUrl: './capes/textures/cape_mig_gold.png',
      description: 'Classic crimson and gold migrator pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_blaze_stripes',
      capeId: 'cape_blaze_stripes',
      name: 'Blaze Stripes Cape',
      category: 'capes',
      priceCoins: 20000,
      rarity: 'Rare',
      badge: 'BLAZE',
      textureUrl: './capes/textures/cape_blaze_stripes.png',
      description: 'Obsidian cape with glowing amber-orange blaze stripes.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_grass_block',
      capeId: 'cape_grass_block',
      name: 'Grass Block Cape',
      category: 'capes',
      priceCoins: 15000,
      rarity: 'Rare',
      badge: 'VANILLA',
      textureUrl: './capes/textures/cape_grass_block.png',
      description: 'Iconic pixel-art grass and earth block cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_cherry_blossom_classic',
      capeId: 'cape_cherry_blossom_classic',
      name: 'Cherry Blossom Classic Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'SAKURA',
      textureUrl: './capes/textures/cape_cherry_blossom_classic.png',
      description: 'Soft pastel pink cherry blossom pixel cape.',
      features: ['Sakura Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_cyan_creeper',
      capeId: 'cape_cyan_creeper',
      name: 'Cyan Creeper Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'CREEPER',
      textureUrl: './capes/textures/cape_cyan_creeper.png',
      description: 'Electric cyan creeper face on jet-black fabric.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_copper_patina',
      capeId: 'cape_copper_patina',
      name: 'Copper Patina Cape',
      category: 'capes',
      priceCoins: 18000,
      rarity: 'Rare',
      badge: 'COPPER',
      textureUrl: './capes/textures/cape_copper_patina.png',
      description: 'Oxidized copper and verdigris gradient pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_zombie_moss',
      capeId: 'cape_zombie_moss',
      name: 'Mossy Creeper Cape',
      category: 'capes',
      priceCoins: 18000,
      rarity: 'Rare',
      badge: 'MOSS',
      textureUrl: './capes/textures/cape_zombie_moss.png',
      description: 'Deep forest moss green pixel-art creeper cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_golden_creeper',
      capeId: 'cape_golden_creeper',
      name: 'Golden Creeper Cape',
      category: 'capes',
      priceCoins: 30000,
      rarity: 'Epic',
      badge: 'GOLD',
      textureUrl: './capes/textures/cape_golden_creeper.png',
      description: 'Radiant golden creeper emblem pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_split_villager',
      capeId: 'cape_split_villager',
      name: 'Split Villager Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'SPECIAL',
      textureUrl: './capes/textures/cape_split_villager.png',
      description: 'Half-zombie, half-villager pixel-art cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_jing_hoy_cyber',
      capeId: 'cape_jing_hoy_cyber',
      name: 'Jing Hoy Cyber Wings Cape',
      category: 'capes',
      priceCoins: 55000,
      rarity: 'Mythic',
      badge: 'CYBER',
      textureUrl: './capes/textures/cape_jing_hoy_cyber.jpg',
      description: 'Neon cyber-winged Jing Hoy edition cape with glowing gold and cyan circuits.',
      features: ['Cyber Wings Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_kira_cyber',
      capeId: 'cape_kira_cyber',
      name: 'Kira Cyber Wings Cape',
      category: 'capes',
      priceCoins: 55000,
      rarity: 'Mythic',
      badge: 'CYBER',
      textureUrl: './capes/textures/cape_kira_cyber.jpg',
      description: 'Neon cyber-winged Kira edition cape with gold typography and electric circuits.',
      features: ['Cyber Wings Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_sky_portal',
      capeId: 'cape_sky_portal',
      name: 'Sky Portal Dimension Cape',
      category: 'capes',
      priceCoins: 45000,
      rarity: 'Legendary',
      badge: 'PORTAL',
      textureUrl: './capes/textures/cape_sky_portal.jpg',
      description: 'Luminous sky-blue swirling dimensional portal cape.',
      features: ['Portal Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_barber_wings',
      capeId: 'cape_barber_wings',
      name: 'Barber Cyber Wings Cape',
      category: 'capes',
      priceCoins: 50000,
      rarity: 'Mythic',
      badge: 'EXCLUSIVE',
      textureUrl: './capes/textures/cape_barber_wings.jpg',
      description: 'Exclusive neon cyber barber shop cape with glowing wings.',
      features: ['Exclusive Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_angkor_apsara',
      capeId: 'cape_angkor_apsara',
      name: 'Angkor Apsara Wings Cape',
      category: 'capes',
      priceCoins: 65000,
      rarity: 'Mythic',
      badge: 'HERITAGE',
      textureUrl: './capes/textures/cape_angkor_apsara.jpg',
      description: 'Majestic Angkor temple Apsara cape with golden cybernetic wings.',
      features: ['Heritage Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_winter_snowflake',
      capeId: 'cape_winter_snowflake',
      name: 'Winter Snowflake Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'WINTER',
      textureUrl: './capes/textures/cape_winter_snowflake.png',
      description: 'Crisp midnight-blue winter cape with pixel snowflake emblem.',
      features: ['Winter Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_emerald_creeper',
      capeId: 'cape_emerald_creeper',
      name: 'Emerald Creeper Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'EMERALD',
      textureUrl: './capes/textures/cape_emerald_creeper.png',
      description: 'Vibrant emerald green pixel creeper cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_sakura_piglin',
      capeId: 'cape_sakura_piglin',
      name: 'Sakura Piglin Cape',
      category: 'capes',
      priceCoins: 28000,
      rarity: 'Epic',
      badge: 'SAKURA',
      textureUrl: './capes/textures/cape_sakura_piglin.png',
      description: 'Pastel pink pixel piglin cape.',
      features: ['Sakura Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_void_dragon',
      capeId: 'cape_void_dragon',
      name: 'Void Dragon Eyes Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'VOID',
      textureUrl: './capes/textures/cape_void_dragon.png',
      description: 'Deep ultraviolet void dragon cape with glowing violet eyes.',
      features: ['Void Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_fire_ice_creeper',
      capeId: 'cape_fire_ice_creeper',
      name: 'Fire & Ice Creeper Cape',
      category: 'capes',
      priceCoins: 45000,
      rarity: 'Mythic',
      badge: 'ELEMENTAL',
      textureUrl: './capes/textures/cape_fire_ice_creeper.png',
      description: 'Dual-elemental split fire and ice creeper cape.',
      features: ['Elemental Split', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_magenta_dragon',
      capeId: 'cape_magenta_dragon',
      name: 'Magenta Dragon Eyes Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'MAGENTA',
      textureUrl: './capes/textures/cape_magenta_dragon.png',
      description: 'Neon magenta dragon silhouette cape with glowing eyes.',
      features: ['Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_green_creeper',
      capeId: 'cape_green_creeper',
      name: 'Green Creeper Classic Cape',
      category: 'capes',
      priceCoins: 18000,
      rarity: 'Rare',
      badge: 'CLASSIC',
      textureUrl: './capes/textures/cape_green_creeper.png',
      description: 'Classic green pixel creeper face cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_earth_stone',
      capeId: 'cape_earth_stone',
      name: 'Earth & Stone Cape',
      category: 'capes',
      priceCoins: 15000,
      rarity: 'Rare',
      badge: 'VANILLA',
      textureUrl: './capes/textures/cape_earth_stone.png',
      description: 'Layered grass, dirt, and stone pixel-art cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_ender_eye',
      capeId: 'cape_ender_eye',
      name: 'Ender Eye Void Cape',
      category: 'capes',
      priceCoins: 30000,
      rarity: 'Epic',
      badge: 'ENDER',
      textureUrl: './capes/textures/cape_ender_eye.png',
      description: 'Glowing purple Ender Eye centered on obsidian void.',
      features: ['Ender Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_crimson_gem_crest',
      capeId: 'cape_crimson_gem_crest',
      name: 'Crimson Gem Crest Cape',
      category: 'capes',
      priceCoins: 28000,
      rarity: 'Epic',
      badge: 'CREST',
      textureUrl: './capes/textures/cape_crimson_gem_crest.png',
      description: 'Bronze and white crest inlaid with twin crimson rubies.',
      features: ['Royal Crest', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_mosaic_prism',
      capeId: 'cape_mosaic_prism',
      name: 'Mosaic Prism Cape',
      category: 'capes',
      priceCoins: 28000,
      rarity: 'Epic',
      badge: 'PRISM',
      textureUrl: './capes/textures/cape_mosaic_prism.png',
      description: 'Vibrant multicolor pixel mosaic with golden core.',
      features: ['Prism Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_violet_heart',
      capeId: 'cape_violet_heart',
      name: 'Violet Heart Frost Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'HEART',
      textureUrl: './capes/textures/cape_violet_heart.png',
      description: 'Frost-white cape featuring a glowing violet pixel heart.',
      features: ['Heart Emblem', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_red_creeper',
      capeId: 'cape_red_creeper',
      name: 'Crimson Creeper Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'CRIMSON',
      textureUrl: './capes/textures/cape_red_creeper.png',
      description: 'Fiery crimson creeper pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_frost_snowflake',
      capeId: 'cape_frost_snowflake',
      name: 'Frost Snowflake Classic Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'FROST',
      textureUrl: './capes/textures/cape_frost_snowflake.png',
      description: 'Deep navy winter cape with crisp white snowflake.',
      features: ['Winter Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_pink_blossom',
      capeId: 'cape_pink_blossom',
      name: 'Pink Blossom Sparkle Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'SAKURA',
      textureUrl: './capes/textures/cape_pink_blossom.png',
      description: 'Bright pink blossom pixel cape with white sparkles.',
      features: ['Sakura Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_og_supporter',
      capeId: 'cape_og_supporter',
      name: 'OG Early Supporter Cape',
      category: 'capes',
      priceCoins: 75000,
      rarity: 'Mythic',
      badge: 'OG SUPPORTER',
      textureUrl: './capes/textures/cape_og_supporter.png',
      description: 'Prestigious OG Early Supporter cape with golden crown and amethyst gem.',
      features: ['OG Exclusive', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_amethyst_portal',
      capeId: 'cape_amethyst_portal',
      name: 'Amethyst Portal Cape',
      category: 'capes',
      priceCoins: 30000,
      rarity: 'Epic',
      badge: 'AMETHYST',
      textureUrl: './capes/textures/cape_amethyst_portal.png',
      description: 'Deep purple amethyst crystal gradient pixel cape.',
      features: ['Amethyst Theme', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_iron_golem',
      capeId: 'cape_iron_golem',
      name: 'Iron Golem Guardian Cape',
      category: 'capes',
      priceCoins: 28000,
      rarity: 'Epic',
      badge: 'GUARDIAN',
      textureUrl: './capes/textures/cape_iron_golem.png',
      description: 'Stoic Iron Golem guardian face pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_obsidian_heart',
      capeId: 'cape_obsidian_heart',
      name: 'Obsidian Ruby Heart Cape',
      category: 'capes',
      priceCoins: 35000,
      rarity: 'Legendary',
      badge: 'RUBY',
      textureUrl: './capes/textures/cape_obsidian_heart.png',
      description: 'Jet-black obsidian cape with a glowing ruby-red heart.',
      features: ['Ruby Heart', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_emerald_core',
      capeId: 'cape_emerald_core',
      name: 'Emerald Core Cyber Cape',
      category: 'capes',
      priceCoins: 30000,
      rarity: 'Epic',
      badge: 'CYBER',
      textureUrl: './capes/textures/cape_emerald_core.png',
      description: 'Obsidian cybernetic frame with glowing emerald energy core.',
      features: ['Cyber Core', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_blaze_dragon_gold',
      capeId: 'cape_blaze_dragon_gold',
      name: 'Blaze Dragon Gold Eyes Cape',
      category: 'capes',
      priceCoins: 40000,
      rarity: 'Legendary',
      badge: 'DRAGON',
      textureUrl: './capes/textures/cape_blaze_dragon_gold.png',
      description: 'Golden-eyed obsidian dragon surrounded by blazing flames.',
      features: ['Dragon Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_youtube_crimson',
      capeId: 'cape_youtube_crimson',
      name: 'YouTube Crimson Creator Cape',
      category: 'capes',
      priceCoins: 50000,
      rarity: 'Mythic',
      badge: 'CREATOR',
      textureUrl: './capes/textures/cape_youtube_crimson.png',
      description: 'Official crimson creator play-button cape with obsidian trim.',
      features: ['Creator Edition', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cape_emerald_creeper_v2',
      capeId: 'cape_emerald_creeper_v2',
      name: 'Emerald Creeper Glow Cape',
      category: 'capes',
      priceCoins: 25000,
      rarity: 'Epic',
      badge: 'EMERALD',
      textureUrl: './capes/textures/cape_emerald_creeper_v2.png',
      description: 'Luminous emerald green creeper pixel cape.',
      features: ['Classic Pixel Art', 'HD Cape Texture', 'Multiplayer Sync'],
    },
    {
      id: 'prod_cosmetic_void_wings',
      name: 'Nebula Dragon Wings',
      category: 'cosmetics',
      priceCoins: 25000,
      rarity: 'Legendary',
      badge: '3D ANIMATED',
      imageUrl: './capes/textures/cape_void_dragon.png',
      description: 'Wearable 3D celestial dragon wings that flap gracefully with your player movements.',
      features: ['Custom 3D Model', 'Flapping Animation', 'Adjustable Spread'],
    },
    {
      id: 'prod_pet_cherry_fox',
      name: 'Cherry Blossom Fox Companion',
      category: 'pets',
      priceCoins: 25000,
      rarity: 'Legendary',
      badge: '3D PET',
      imageUrl: './pets/pet_fox.png',
      description: 'Loyal miniature white fox adorned with cherry blossom wreaths that follows your steps.',
      features: ['Companion Follow AI', 'Sitting & Sleeping Emotes', 'Interactive Petting Sound'],
    },
    {
      id: 'prod_particle_cherry_petals',
      name: 'Cherry Blossom Petals Aura',
      category: 'particles',
      priceCoins: 15000,
      rarity: 'Rare',
      badge: 'PARTICLE',
      imageUrl: './capes/textures/cape_cherry_blossom_classic.png',
      description: 'Radiate gentle glowing cherry blossom petals and springtime shimmer wherever you walk.',
      features: ['Dynamic Particle Trails', 'Customizable Density', 'Multiplayer In-Game Sync'],
    },
    {
      id: 'prod_name_chroma_rgb',
      name: 'Chroma RGB Gradient Nametag',
      category: 'names',
      priceCoins: 10000,
      rarity: 'Epic',
      badge: 'ANIMATED',
      imageUrl: './capes/textures/cape_mosaic_prism.png',
      description: 'Smooth animated rainbow gradient across your multiplayer nametag and launcher profile.',
      features: ['Live In-Game Animation', 'Chat Prefix Sync', 'Custom Speed Controls'],
    },
    {
      id: 'prod_bundle_cherry_collection',
      name: 'Cherry Blossom Master Bundle',
      category: 'bundles',
      priceCoins: 45000,
      rarity: 'Mythic',
      badge: 'BEST VALUE',
      imageUrl: './capes/textures/cape_sakura_piglin.png',
      description: 'Complete Cherry Grove set: includes Cherry Blossom Cape, Fox Pet, Petal Aura, and Pink Nametag with 30% savings!',
      features: ['Includes 4 Complete Items', 'Exclusive Cherry Grove Title', 'Instant Atomic Unlock'],
    },
    {
      id: 'prod_rank_vip_permanent',
      name: 'VORTEX VIP Lifetime Membership',
      category: 'premium',
      priceCoins: 50000,
      rarity: 'Mythic',
      badge: 'LIFETIME',
      imageUrl: './logo.png',
      description: 'Permanent VIP status across all VORTEX CLIENT services with 2x coin multipliers and golden badge.',
      features: ['Gold VIP Nametag', '2x Top-Up Bonus Coins', 'All Future Capes 20% Off'],
    },
  ];

  // Canonical cape ID mapper
  const resolveCapeTargetId = (item: any): string => {
    if (!item) return '';
    if (item.capeId) return item.capeId;
    const id = (item.id || '').toLowerCase();
    if (id.includes('ender_portal') || id.includes('ender-portal')) return 'cape_ender_portal_dragon';
    if (id.includes('paladin')) return 'cape_paladin_cross';
    if (id.includes('cherry')) return 'cape_cherry_blossom';
    if (id.includes('jing')) return 'cape_jing_hoy';
    if (id.includes('galaxy') || id.includes('portal')) return 'cape_vortex_portal';
    if (id.includes('inferno') || id.includes('shadow')) return 'cape_inferno_crown';
    if (id.includes('founder') || id.includes('vortex_dragon') || id.includes('vortex')) return 'cape_vortex_founder';
    return item.id;
  };

  // Helper to check if item is owned
  const checkIsOwned = (item: any) => {
    const owned = wallet?.ownedItems || [];
    const targetCape = resolveCapeTargetId(item);
    const isCapeItem = item.category === 'capes' || item.itemType === 'cape' || !!item.capeId;
    return (
      owned.includes(item.id) ||
      (targetCape && owned.includes(targetCape)) ||
      (item.slug && owned.includes(item.slug)) ||
      (isCapeItem && item.id.includes('cherry') && owned.some((x: string) => x.includes('cherry'))) ||
      (isCapeItem && item.id.includes('jing_hoy') && owned.some((x: string) => x.includes('jing_hoy') || x.includes('jing-hoy'))) ||
      (isCapeItem && item.id.includes('vortex') && owned.some((x: string) => x.includes('cape') && x.includes('vortex'))) ||
      (isCapeItem && item.id.includes('inferno') && owned.some((x: string) => x.includes('inferno')))
    );
  };

  // Helper to check if cape or store item is currently equipped
  const checkIsEquipped = (item: any) => {
    const isCapeItem = item.category === 'capes' || item.itemType === 'cape' || !!item.capeId;
    if (isCapeItem) {
      if (!equippedCape) return false;
      const currentId = equippedCape.id;
      const targetCape = resolveCapeTargetId(item);
      if (targetCape && targetCape === currentId) return true;
      if (item.capeId && item.capeId === currentId) return true;
      if (item.id === currentId) return true;
      if (item.id.includes('ender_portal') && currentId.includes('ender_portal')) return true;
      if (item.id.includes('paladin') && currentId.includes('paladin')) return true;
      if (item.id.includes('cherry') && currentId.includes('cherry')) return true;
      if (item.id.includes('jing_hoy') && currentId.includes('jing')) return true;
      if ((item.id.includes('galaxy') || item.id.includes('portal')) && (currentId.includes('galaxy') || currentId.includes('portal'))) return true;
      if (item.id.includes('inferno') && currentId.includes('inferno')) return true;
      if ((item.id.includes('founder') || item.id.includes('vortex_dragon')) && currentId.includes('founder')) return true;
      return false;
    }
    if (equippedPet && (equippedPet.id === item.id || equippedPet.slug === item.slug)) return true;
    return inventory.some((inv: any) => inv.id === item.id && inv.isEquipped);
  };

  // Handle purchasing or equipping an item
  const handlePurchase = async (item: any) => {
    const isOwned = checkIsOwned(item);
    const isCapeItem = item.category === 'capes' || item.itemType === 'cape' || !!item.capeId;
    if (isOwned) {
      if (isCapeItem) {
        const capeTargetId = resolveCapeTargetId(item);
        await equipCape(capeTargetId);
      } else if (checkIsEquipped(item)) {
        await unequipStoreItem(item);
      } else {
        await equipStoreItem(item);
      }
      return;
    }

    const price = item.priceCoins || item.price_coins || 0;
    if (vCoins < price) {
      const missing = price - vCoins;
      addToast('error', 'Insufficient Coins', `You need ${missing.toLocaleString()} more V-Coins to purchase ${item.name}.`);
      return;
    }

    setPurchasingId(item.id);
    try {
      const success = await buyStoreItem(item);
      if (success) {
        if (isCapeItem) {
          const capeTargetId = resolveCapeTargetId(item);
          await equipCape(capeTargetId);
        } else if (item.category === 'pets' || item.itemType === 'pet') {
          await equipStoreItem(item);
        }
        await loadProducts();
      }
    } finally {
      setPurchasingId(null);
    }
  };

  // Resolve Cape Texture URL for 3D Viewer
  const getCapeTexture = (item: any) => {
    if (!item) return './capes/textures/cape_cherry_blossom.png';
    const raw = item.texture_url || item.textureUrl || '';
    if (raw) return raw.startsWith('/capes/') ? '.' + raw : raw;
    if (item.id.includes('ender_portal') || item.id.includes('ender-portal')) return './capes/textures/cape_ender_portal_dragon.png';
    if (item.id.includes('paladin')) return './capes/textures/cape_paladin_cross.png';
    if (item.id.includes('cherry')) return './capes/textures/cape_cherry_blossom.png';
    if (item.id.includes('jing')) return './capes/textures/cape_jing_hoy.png';
    if (item.id.includes('inferno')) return './capes/textures/cape_inferno_crown.png';
    if (item.id.includes('portal') || item.id.includes('galaxy')) return './capes/textures/cape_vortex_portal.png';
    return './capes/textures/cape_vortex_founder.png';
  };

  const getRarityBadgeColor = (rarity: string) => {
    switch (rarity) {
      case 'Mythic':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'Legendary':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'Epic':
        return 'bg-pink-500/20 text-pink-300 border-pink-500/40';
      case 'Rare':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    }
  };

  // Graphic preview helper matching high fidelity aesthetic
  const renderItemGraphic = (item: any) => {
    const isCapeItem = item.category === 'capes' || item.itemType === 'cape' || !!item.capeId;
    if (isCapeItem) {
      const targetId = resolveCapeTargetId(item);
      const previewPath = item.previewUrl?.startsWith('/capes/')
        ? '.' + item.previewUrl
        : item.preview_url?.startsWith('/capes/')
        ? '.' + item.preview_url
        : `./capes/previews/${targetId}.png`;
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-b from-[#161026] via-[#0e0a1a] to-black border border-purple-500/30 flex items-center justify-center p-2 relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <img
            src={previewPath}
            alt={item.name}
            className="h-full w-auto object-contain rounded drop-shadow-[0_0_12px_rgba(168,85,247,0.45)]"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      );
    }

    const isPet = item.category === 'pets' || item.name.toLowerCase().includes('pet') || item.name.toLowerCase().includes('fox');
    if (isPet) {
      const rawImg = item.imageUrl || item.image_url || item.previewUrl || item.preview_url || '';
      const hasSprite = rawImg.startsWith('./pets/') || rawImg.startsWith('/pets/');
      const spritePath = hasSprite ? (rawImg.startsWith('/pets/') ? '.' + rawImg : rawImg) : '';
      if (spritePath) {
        return (
          <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#25102a] via-[#170a1a] to-black border border-pink-500/25 flex items-center justify-center p-2 relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
            <img
              src={spritePath}
              alt={item.name}
              className="h-full w-auto object-contain drop-shadow-[0_6px_14px_rgba(244,114,182,0.4)]"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        );
      }
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#25102a] via-[#170a1a] to-black border border-pink-500/25 flex flex-col items-center justify-center p-2 relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Heart className="w-11 h-11 text-pink-400 drop-shadow-[0_0_14px_rgba(244,114,182,0.75)] animate-pulse" />
          <span className="text-[10px] font-black font-mono tracking-wider text-pink-200 mt-1">COMPANION</span>
        </div>
      );
    }

    const isCherry = item.id.includes('cherry') || item.name.toLowerCase().includes('cherry');
    const isJingHoy = item.id.includes('jing_hoy') || item.name.toLowerCase().includes('jing hoy');
    const isVortex = item.id.includes('vortex') || item.name.toLowerCase().includes('vortex');
    const isGalaxy = item.id.includes('galaxy') || item.name.toLowerCase().includes('galaxy');
    const isWings = item.id.includes('wings') || item.name.toLowerCase().includes('wings');
    const isParticle = item.category === 'particles' || item.name.toLowerCase().includes('particle') || item.name.toLowerCase().includes('spark');
    const isName = item.category === 'names' || item.name.toLowerCase().includes('nametag') || item.name.toLowerCase().includes('gradient');
    const isBundle = item.category === 'bundles' || item.name.toLowerCase().includes('bundle');
    const isRank = item.category === 'premium' || item.category === 'ranks' || item.name.toLowerCase().includes('vip');

    if (isCherry) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#2b0c1e] via-[#45102c] to-[#1a0612] border border-pink-500/40 flex flex-col items-center justify-center p-2 relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Sparkles className="w-12 h-12 text-pink-300 animate-pulse drop-shadow-[0_0_12px_rgba(244,114,182,0.8)]" />
          <span className="text-[10px] font-black font-mono tracking-wider text-pink-200 mt-1">SAKURA</span>
        </div>
      );
    }

    if (isJingHoy) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-b from-[#092215] via-[#05140c] to-black border border-amber-400/50 flex flex-col items-center justify-between p-2 shadow-inner relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <div className="flex items-center justify-between w-full px-2 pt-1">
            <span className="text-[10px] font-black font-mono tracking-widest text-amber-300">JING</span>
            <span className="text-[9px] text-amber-400/80 font-mono">2026</span>
          </div>
          <svg className="w-12 h-12 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 5C14 3 10 3 8 5C6 7 8 10 12 12C16 14 18 17 16 19C14 21 10 21 8 19" strokeLinecap="round" />
            <circle cx="16" cy="7" r="1" fill="#FBBF24" />
          </svg>
          <span className="text-[10px] font-black font-mono tracking-widest text-teal-300 pb-1">HOY</span>
        </div>
      );
    }

    if (isVortex) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-purple-950 via-[#180a2b] to-black flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <svg className="w-14 h-14 text-purple-400 drop-shadow-[0_0_16px_rgba(168,85,247,0.7)] animate-pulse" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="40" stroke="#A855F7" strokeWidth="6" strokeDasharray="180 50" />
            <circle cx="50" cy="50" r="26" stroke="#EC4899" strokeWidth="5" strokeDasharray="100 40" />
            <circle cx="50" cy="50" r="14" stroke="#FFF" strokeWidth="4" />
          </svg>
        </div>
      );
    }

    if (isGalaxy) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#12082b] via-[#240b36] to-[#0d071a] flex items-center justify-center p-3 relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 blur-sm opacity-70 animate-pulse" />
          <Sparkles className="w-8 h-8 text-white absolute drop-shadow-md" />
        </div>
      );
    }

    if (isWings) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#0b1a24] via-[#102a3a] to-black flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Palette className="w-12 h-12 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]" />
        </div>
      );
    }

    if (isParticle) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#1a142e] via-[#110d20] to-black flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Zap className="w-12 h-12 text-amber-300 drop-shadow-[0_0_15px_rgba(252,211,77,0.7)]" />
        </div>
      );
    }

    if (isName) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-r from-purple-900/50 via-pink-900/50 to-amber-900/50 flex flex-col items-center justify-center p-2 border border-purple-500/30 group-hover:scale-105 transition-transform duration-300">
          <Tag className="w-8 h-8 text-pink-300 mb-1" />
          <span className="text-[10px] font-black font-mono tracking-wider text-white">VIP TAG</span>
        </div>
      );
    }

    if (isBundle) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-[#2e1805] via-[#1f0f04] to-black border border-amber-500/40 flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Package className="w-12 h-12 text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.7)]" />
        </div>
      );
    }

    if (isRank) {
      return (
        <div className="w-full h-full rounded-xl bg-gradient-to-tr from-amber-950 via-[#261b0a] to-black flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
          <Crown className="w-14 h-14 text-amber-400 drop-shadow-[0_0_18px_rgba(251,191,36,0.8)]" />
        </div>
      );
    }

    return (
      <div className="w-full h-full rounded-xl bg-gradient-to-tr from-purple-950/40 via-[#141021] to-black flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
        <Package className="w-12 h-12 text-purple-400" />
      </div>
    );
  };

  // Filter and sort products
  const filteredProducts = [...adminCapes, ...products].filter((p) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      p.category === selectedCategory ||
      (selectedCategory === 'capes' && (p.category === 'capes' || p.itemType === 'cape')) ||
      (selectedCategory === 'animated_capes' &&
        (p.category === 'capes' || p.itemType === 'cape') &&
        (p.animated || p.rarity === 'Mythic' || /ANIMATED|COSMIC|CYBER|FLAME|INFERNO|PORTAL|VORTEX/i.test(p.badge || ''))) ||
      (selectedCategory === 'cosmetics' && (p.category === 'cosmetics' || p.itemType === 'cosmetic')) ||
      (selectedCategory === 'premium' && (p.category === 'premium' || p.category === 'ranks'));

    const matchesRarity =
      rarityFilter === 'all' ||
      (p.rarity && p.rarity.toLowerCase() === rarityFilter.toLowerCase());

    const matchesSearch =
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesRarity && matchesSearch;
  }).sort((a, b) => {
    if (sortBy === 'lowest') return (a.priceCoins || a.price_coins || 0) - (b.priceCoins || b.price_coins || 0);
    if (sortBy === 'highest') return (b.priceCoins || b.price_coins || 0) - (a.priceCoins || a.price_coins || 0);
    if (sortBy === 'newest') return (b.id || '').localeCompare(a.id || '');
    return 0; // Featured
  });

  const isCapeCategoryActive = selectedCategory === 'capes';
  const playerSkinUrl = selectedAccount?.skinUrl || 'https://mc-heads.net/skin/Brendan';

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in text-slate-100">
      {/* ============================================================ */}
      {/* 1. STORE CATALOG FILTER BAR, SEARCH & CONTROLS               */}
      {/* ============================================================ */}
      <div className="flex flex-col gap-3 bg-[#12101F]/80 border border-purple-500/25 p-4 rounded-2xl backdrop-blur-md">
        {/* Category Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full py-1">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  if (cat.id === 'capes' && !previewCape) {
                    const firstCape = products.find((p) => p.category === 'capes');
                    if (firstCape) setPreviewCape(firstCape);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-purple-600 text-white border border-purple-400 shadow-glow-purple'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-Filters: Search, Rarity & Sort */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-purple-500/15">
          {/* Rarity Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mr-1">Rarity:</span>
            {rarityOptions.map((r) => (
              <button
                key={r.id}
                onClick={() => setRarityFilter(r.id)}
                className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg transition-all ${
                  rarityFilter === r.id
                    ? 'bg-purple-900/80 text-purple-200 border border-purple-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Search & Sort Select */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#090810] border border-purple-500/30 rounded-xl pl-8 pr-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#090810] border border-purple-500/30 rounded-xl px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-purple-400 cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="lowest">Lowest Price</option>
              <option value="highest">Highest Price</option>
              <option value="newest">Newest</option>
            </select>

            <button
              onClick={() => setAdminOpen(true)}
              className="px-3 py-1 rounded-xl bg-purple-950/70 hover:bg-purple-800/80 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Admin Store Dashboard"
            >
              <Shield className="w-3.5 h-3.5 text-pink-400" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. DEDICATED 3D CAPE PREVIEW LAYOUT (WHEN CAPES TAB ACTIVE)   */}
      {/* ============================================================ */}
      {isCapeCategoryActive && previewCape && (
        <div className="bg-[#12101F]/90 border border-purple-500/30 rounded-2xl p-5 backdrop-blur-md grid grid-cols-1 lg:grid-cols-3 gap-6 shadow-2xl">
          {/* Left Column: Cape Info & Selector Quick Pick */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono uppercase font-black border ${getRarityBadgeColor(previewCape.rarity || 'Legendary')}`}>
                  {previewCape.rarity || 'Legendary'}
                </span>
                {previewCape.badge && (
                  <span className="text-[10px] bg-pink-500/20 text-pink-300 px-2.5 py-0.5 rounded-full font-mono uppercase font-black border border-pink-500/40">
                    {previewCape.badge}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black text-white tracking-wide">{previewCape.name}</h2>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                {previewCape.description || 'Exclusive permanent Minecraft cosmetic unlock.'}
              </p>

              <div className="mt-4 flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Features</span>
                {(previewCape.features || ['Multiplayer Synchronized', 'Dynamic Physics', 'OptiFine & Fabric Visible']).map((f: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-purple-200">
                    <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-purple-500/20">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Quick Select Cape</span>
              <div className="flex items-center gap-2 mt-2 overflow-x-auto py-1">
                {products
                  .filter((p) => p.category === 'capes' || p.capeId)
                  .map((cape) => (
                    <button
                      key={cape.id}
                      onClick={() => setPreviewCape(cape)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                        previewCape.id === cape.id
                          ? 'bg-purple-600 text-white border-purple-400 shadow-glow-purple'
                          : 'bg-[#0b0a14] text-slate-400 hover:text-white border-purple-500/20'
                      }`}
                    >
                      {cape.name}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Center Column: Interactive 3D Minecraft Character with Cape Attached */}
          <div className="flex flex-col items-center justify-center relative min-h-[360px]">
            <div className="absolute top-2 left-2 flex items-center gap-1.5 text-[10px] text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded-full border border-purple-500/30">
              <Eye className="w-3 h-3 text-pink-400" />
              <span>3D Interactive Cape View</span>
            </div>
            <SkinViewer3D
              skinUrl={playerSkinUrl}
              capeUrl={getCapeTexture(previewCape)}
              width={260}
              height={340}
              showBackDefault={true}
            />
            <span className="text-[10px] text-slate-400 mt-2">
              Drag to rotate • Scroll to zoom • Back view displays cape
            </span>
          </div>

          {/* Right Column: Price & Buy / Equip Action Box */}
          <div className="flex flex-col justify-between bg-[#0a0914] p-5 rounded-xl border border-purple-500/20 shadow-inner">
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Pricing & Ownership</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-black text-amber-400 font-mono">
                  {(previewCape.priceCoins || previewCape.price_coins || 0).toLocaleString()}
                </span>
                <span className="text-xs font-bold text-amber-300 font-mono">V-COINS</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Your Balance:{' '}
                <span className="font-mono font-bold text-amber-400">{vCoins.toLocaleString()} V-Coins</span>
              </p>

              <div className="mt-4 p-3 rounded-xl bg-purple-950/30 border border-purple-500/20 text-xs text-purple-200">
                <p className="font-bold text-white mb-1">In-Game Integration</p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Automatically syncs to your VORTEX profile and in-game client mod. Visible to all players using the VORTEX cosmetic protocol.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {checkIsEquipped(previewCape) ? (
                <div className="flex flex-col gap-2">
                  <div className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-black text-xs uppercase flex items-center justify-center gap-2">
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Cape Currently Equipped</span>
                  </div>
                  <button
                    onClick={() => unequipCape()}
                    className="w-full py-2 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-500/35 text-red-300 font-bold text-xs uppercase flex items-center justify-center gap-1.5 transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Unequip Cape</span>
                  </button>
                </div>
              ) : checkIsOwned(previewCape) ? (
                <button
                  onClick={() => handlePurchase(previewCape)}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-glow-purple"
                >
                  <Sparkles className="w-4 h-4 text-purple-200" />
                  <span>Equip Cape Now</span>
                </button>
              ) : (
                <button
                  onClick={() => handlePurchase(previewCape)}
                  disabled={purchasingId === previewCape.id}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-glow-purple disabled:opacity-50"
                >
                  {purchasingId === previewCape.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Purchase...</span>
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4 stroke-[2.5]" />
                      <span>Buy Now for {(previewCape.priceCoins || previewCape.price_coins || 0).toLocaleString()} Coins</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. STORE PRODUCTS GRID (REAL 8 CATEGORIES)                   */}
      {/* ============================================================ */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <h2 className="text-sm font-black text-white tracking-wider uppercase">
              {categories.find((c) => c.id === selectedCategory)?.label || 'Store Catalog'} ({filteredProducts.length})
            </h2>
          </div>
          <span className="text-xs text-purple-300/70 font-mono">Real-time persistent V-Coins unlock</span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 bg-[#12101F]/40 border border-purple-500/20 rounded-2xl">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            <p className="text-xs text-slate-400 font-bold">Loading store catalog...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 bg-[#12101F]/40 border border-purple-500/20 rounded-2xl text-center p-6">
            <Package className="w-10 h-10 text-slate-600 mb-1" />
            <h3 className="text-sm font-bold text-slate-300">No Items Found</h3>
            <p className="text-xs text-slate-500">Try choosing another category, rarity filter, or clearing your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((item) => {
              const isOwned = checkIsOwned(item);
              const isEquipped = checkIsEquipped(item);
              const price = item.priceCoins || item.price_coins || 0;
              const isPurchasing = purchasingId === item.id;
              const isCape = item.category === 'capes' || item.capeId;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between p-4 rounded-2xl border transition-all bg-[#12101F]/90 backdrop-blur-md group hover:border-purple-500/60 shadow-lg ${
                    isEquipped
                      ? 'border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)] bg-gradient-to-b from-[#131d1a] to-[#12101F]'
                      : isOwned
                      ? 'border-purple-500/40'
                      : 'border-purple-500/20'
                  }`}
                >
                  <div>
                    {/* Item Preview Display */}
                    <div className="relative aspect-[4/3] rounded-xl bg-gradient-to-tr from-[#0a0814] via-[#141024] to-[#0a0814] p-2 border border-purple-500/25 flex items-center justify-center mb-3 overflow-hidden shadow-inner">
                      {renderItemGraphic(item)}

                      {/* Rarity & Badge Pills */}
                      <span className={`absolute top-2 left-2 text-[9px] px-2 py-0.5 rounded-full font-mono uppercase font-black border backdrop-blur-sm ${getRarityBadgeColor(item.rarity || 'Legendary')}`}>
                        {item.rarity || 'Legendary'}
                      </span>

                      {item.badge && (
                        <span className="absolute top-2 right-2 text-[8px] bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded-full font-mono uppercase font-black border border-pink-500/40 backdrop-blur-sm">
                          {item.badge}
                        </span>
                      )}

                      {/* 3D Preview button overlay for capes */}
                      {isCape && (
                        <button
                          onClick={() => {
                            setPreviewCape(item);
                            setSelectedCategory('capes');
                          }}
                          className="absolute bottom-2 right-2 bg-black/80 hover:bg-purple-600 text-white text-[10px] font-bold px-2 py-1 rounded-lg border border-purple-500/30 flex items-center gap-1 transition-all"
                        >
                          <Eye className="w-3 h-3" />
                          <span>3D View</span>
                        </button>
                      )}
                    </div>

                    <h3 className="font-black text-sm text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {item.description || 'Exclusive permanent Minecraft cosmetic unlock.'}
                    </p>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="mt-4 pt-3 border-t border-purple-500/15 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-400 font-mono">
                      <Coins className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>{price.toLocaleString()}</span>
                    </div>

                    {isEquipped ? (
                      <button
                        onClick={() => (isCape ? unequipCape() : unequipStoreItem(item))}
                        className="flex items-center gap-1 bg-emerald-500/20 hover:bg-red-500/25 text-emerald-300 hover:text-red-300 border border-emerald-500/40 hover:border-red-500/40 text-[11px] font-black px-3.5 py-1.5 rounded-xl font-mono uppercase transition-all"
                        title="Click to unequip"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Equipped</span>
                      </button>
                    ) : isOwned ? (
                      <button
                        onClick={() => handlePurchase(item)}
                        className="px-3.5 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/40 hover:shadow-glow-purple"
                      >
                        <Sparkles className="w-3 h-3 text-purple-300" />
                        <span>{isCape ? 'Equip Cape' : 'Equip'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePurchase(item)}
                        disabled={isPurchasing}
                        className="px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-glow-purple disabled:opacity-50"
                      >
                        {isPurchasing ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Buying...</span>
                          </>
                        ) : (
                          <>
                            <span>Buy</span>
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
      </section>

      {/* Admin Login & Add Cape Modal */}
      {adminOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-4 h-4 text-pink-400" />
                {adminLoggedIn ? 'Admin Store — Add Cape' : 'Admin Login'}
              </h3>
              <button onClick={() => setAdminOpen(false)} className="text-slate-400 hover:text-white">
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {!adminLoggedIn ? (
              <form onSubmit={handleAdminLogin} className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Admin Username (admin)"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  className="bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                  required
                />
                <input
                  type="password"
                  placeholder="Password (vortex2026)"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  className="bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                  required
                />
                {adminError && <p className="text-xs text-rose-400">{adminError}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black text-xs uppercase tracking-wider"
                >
                  Login to Admin Dashboard
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminAddCape} className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Cape Name (e.g. VORTEX Dragon)"
                  value={newCapeName}
                  onChange={(e) => setNewCapeName(e.target.value)}
                  className="bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                  required
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Price (V-Coins)"
                    value={newCapePrice}
                    onChange={(e) => setNewCapePrice(e.target.value)}
                    className="flex-1 bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                    required
                  />
                  <select
                    value={newCapeRarity}
                    onChange={(e) => setNewCapeRarity(e.target.value)}
                    className="bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Common">Common</option>
                    <option value="Rare">Rare</option>
                    <option value="Epic">Epic</option>
                    <option value="Legendary">Legendary</option>
                    <option value="Mythic">Mythic</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Description"
                  value={newCapeDesc}
                  onChange={(e) => setNewCapeDesc(e.target.value)}
                  className="bg-[#090810] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white"
                />
                <label className="flex flex-col gap-1 text-[11px] text-purple-300">
                  <span>Upload Cape Texture (PNG/JPG):</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = String(reader.result || '');
                        const img = new window.Image();
                        img.onload = () => {
                          const canvas = document.createElement('canvas');
                          canvas.width = 128;
                          canvas.height = 64;
                          const ctx = canvas.getContext('2d');
                          if (ctx) {
                            ctx.imageSmoothingEnabled = false;
                            ctx.drawImage(img, 0, 0, 128, 64);
                            setNewCapeImg(canvas.toDataURL('image/png'));
                          } else {
                            setNewCapeImg(dataUrl);
                          }
                        };
                        img.onerror = () => setNewCapeImg(dataUrl);
                        img.src = dataUrl;
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="text-xs text-slate-300"
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs uppercase tracking-wider"
                >
                  Add Cape to Store
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
