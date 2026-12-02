import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { SkinViewer3D } from '../components/SkinViewer3D';
import vortexModMenuBg from '../assets/vortex-mod-menu.jpg';
import {
  Check,
  Sparkles,
  Shield,
  Coins,
  CheckCircle2,
  XCircle,
  Trash2,
  ShoppingBag,
  Sliders,
  Heart,
} from 'lucide-react';

export const CosmeticsPage: React.FC = () => {
  const {
    capes,
    equippedCape,
    equipCape,
    unequipCape,
    deleteCustomCape,
    capeSettings,
    updateCapeSettings,
    inventory,
    equippedPet,
    equipStoreItem,
    unequipStoreItem,
    selectedAccount,
    setActiveTopUpModal,
    setActiveTab,
  } = useLauncherStore();

  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);
  const [cosmeticView, setCosmeticView] = useState<'capes' | 'pets'>('capes');

  const ownedPets = inventory.filter((i: any) => i.category === 'pets' || i.itemType === 'pet');

  const previewTarget =
    capes.find((c) => c.id === selectedPreviewId) ||
    equippedCape ||
    capes[0] ||
    null;

  const coinPacks = [
    { name: '1,000 V-Coins', coins: 1000, price: '$4.99', bestValue: false },
    { name: '2,500 V-Coins', coins: 2500, bonus: 250, price: '$9.99', bestValue: true },
    { name: '5,000 V-Coins', coins: 5000, bonus: 750, price: '$19.99', bestValue: false },
  ];

  const normalizePreviewSrc = (url?: string) => {
    if (!url) return undefined;
    if (url.startsWith('/capes/')) return '.' + url;
    return url;
  };

  const renderCapeGraphic = (cape: any) => {
    const imgSrc = normalizePreviewSrc(cape.previewUrl || cape.textureUrl);
    if (imgSrc && (imgSrc.startsWith('data:image/') || imgSrc.startsWith('./capes/') || imgSrc.startsWith('http'))) {
      return (
        <img
          src={imgSrc}
          alt={cape.name}
          className="w-full h-full object-contain rounded transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      );
    }

    return (
      <div className="w-full h-full rounded bg-gradient-to-b from-purple-950/80 to-black flex items-center justify-center">
        <Shield className="w-7 h-7 text-purple-400" />
      </div>
    );
  };

  const getRarityStyle = (rarity?: string) => {
    switch ((rarity || '').toLowerCase()) {
      case 'mythic':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'legendary':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'custom':
        return 'bg-pink-500/20 text-pink-300 border-pink-500/40';
      case 'epic':
        return 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40';
      default:
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Top Main Grid Layout */}
      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Left Panel: Cape System & Preview (7 cols) */}
        <section className="col-span-12 lg:col-span-7 bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-2xl">
          <div>
            <div className="flex items-center justify-between border-b border-purple-500/20 pb-3 mb-4">
              <div>
                <h2 className="text-xs font-black tracking-wider text-white uppercase">CAPE SYSTEM & 3D PREVIEW</h2>
                <div className="flex items-center gap-4 mt-2">
                  <button
                    onClick={() => setCosmeticView('capes')}
                    className={`text-xs font-bold pb-1 transition-colors ${
                      cosmeticView === 'capes'
                        ? 'text-purple-300 border-b-2 border-purple-500'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    My Capes ({capes.length})
                  </button>
                  <button
                    onClick={() => setCosmeticView('pets')}
                    className={`text-xs font-bold pb-1 transition-colors flex items-center gap-1 ${
                      cosmeticView === 'pets'
                        ? 'text-pink-300 border-b-2 border-pink-500'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>My Pets ({ownedPets.length})</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="text-xs font-bold text-slate-400 hover:text-pink-300 transition-colors flex items-center gap-1 pb-1"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Browse Store</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {equippedCape ? (
                  <button
                    onClick={() => unequipCape()}
                    className="flex items-center gap-1.5 text-[11px] font-bold bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/35 px-3 py-1 rounded-full transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Unequip Cape</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                    No Cape Equipped
                  </span>
                )}
              </div>
            </div>

            {/* 3D Model + Grid of Capes */}
            <div className="grid grid-cols-12 gap-4 items-start">
              {/* 3D Skin Viewer showing Back with Cape */}
              <div className="col-span-12 sm:col-span-5 flex flex-col items-center">
                <SkinViewer3D
                  skinUrl={selectedAccount?.skinUrl || 'https://mc-heads.net/skin/Brendan'}
                  capeUrl={
                    capeSettings.enableCape
                      ? (selectedPreviewId ? previewTarget?.textureUrl : equippedCape?.textureUrl)
                      : undefined
                  }
                  width={205}
                  height={285}
                  showBackDefault={true}
                />

                {/* Previewing vs Equipped Action Box */}
                {previewTarget && (
                  <div className="w-full mt-3 p-3 rounded-xl bg-[#0b0a14] border border-purple-500/20 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white truncate">{previewTarget.name}</span>
                      <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full border ${getRarityStyle(previewTarget.rarity)}`}>
                        {previewTarget.rarity || 'Rare'}
                      </span>
                    </div>
                    {equippedCape?.id === previewTarget.id ? (
                      <button
                        onClick={() => unequipCape()}
                        className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-red-500/25 text-emerald-300 hover:text-red-300 border border-emerald-500/40 hover:border-red-500/40 font-black text-[10px] uppercase tracking-wider transition-all"
                      >
                        Equipped — Click to Unequip
                      </button>
                    ) : (
                      <button
                        onClick={() => equipCape(previewTarget.id)}
                        className="w-full py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black text-[10px] uppercase tracking-wider transition-all shadow-glow-purple"
                      >
                        Equip This Cape
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Capes OR Pets Grid */}
              {cosmeticView === 'pets' ? (
                <div className="col-span-12 sm:col-span-7 flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {ownedPets.length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#161424]/70 border border-purple-500/20 text-center flex flex-col items-center gap-2">
                      <Heart className="w-8 h-8 text-pink-400" />
                      <span className="text-xs font-bold text-white">No Pets Unlocked Yet</span>
                      <p className="text-[11px] text-slate-400">
                        Unlock Fox, Red Panda, Duck, Penguin, Raven, and more in Store → Pets.
                      </p>
                      <button
                        onClick={() => setActiveTab('store')}
                        className="mt-1 px-4 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold"
                      >
                        Browse Pet Store
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {ownedPets.map((pet: any) => {
                        const isEq = equippedPet?.id === pet.id || pet.isEquipped;
                        const img = pet.imageUrl?.startsWith('/pets/')
                          ? '.' + pet.imageUrl
                          : pet.imageUrl || `./pets/${pet.id.replace(/^prod_/, '')}.png`;
                        return (
                          <div
                            key={pet.id}
                            onClick={() => (isEq ? unequipStoreItem(pet) : equipStoreItem(pet))}
                            className={`relative flex flex-col items-center justify-between p-3 rounded-xl border transition-all cursor-pointer group ${
                              isEq
                                ? 'bg-pink-950/50 border-pink-500 shadow-[0_0_16px_rgba(236,72,153,0.3)]'
                                : 'bg-[#181628]/60 border-purple-500/15 hover:border-pink-500/50'
                            }`}
                          >
                            {isEq && (
                              <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center z-10">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                            )}
                            <div className="w-20 h-20 rounded-lg p-1.5 bg-[#0f0d19] border border-pink-500/20 flex items-center justify-center">
                              <img src={img} alt={pet.name} className="w-full h-full object-contain" />
                            </div>
                            <span className="text-[11px] font-bold text-white text-center mt-1.5 line-clamp-1">
                              {pet.name}
                            </span>
                            <span className="text-[9px] text-emerald-400 font-mono uppercase">
                              {isEq ? 'Equipped Companion' : 'Click to Equip'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="col-span-12 sm:col-span-7 grid grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {capes.map((cape) => {
                  const isEquipped = equippedCape?.id === cape.id;
                  const isPreviewing = previewTarget?.id === cape.id;
                  const isCustom = cape.type === 'custom' || cape.id.startsWith('custom-');

                  return (
                    <div
                      key={cape.id}
                      onClick={() => {
                        setSelectedPreviewId(cape.id);
                        equipCape(cape.id);
                      }}
                      className={`relative flex flex-col items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer group ${
                        isEquipped
                          ? 'bg-purple-950/60 border-purple-500 shadow-glow-purple'
                          : isPreviewing
                          ? 'bg-[#211d38] border-pink-500/60'
                          : 'bg-[#181628]/60 border-purple-500/15 hover:border-purple-500/50 hover:bg-[#1e1b33]'
                      }`}
                    >
                      {/* Active Checkmark Pill */}
                      {isEquipped && (
                        <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-glow-green z-10">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}

                      {/* Delete Custom Cape Button */}
                      {isCustom && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCustomCape(cape.id);
                          }}
                          className="absolute top-2 left-2 p-1 rounded-md bg-black/60 hover:bg-red-500/80 text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity z-10"
                          title="Delete Custom Cape"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}

                      {/* Cape Visual Display */}
                      <div className="w-16 h-20 rounded-lg overflow-hidden border border-purple-400/30 p-1 my-1 shadow-inner bg-[#0f0d19] flex items-center justify-center">
                        {renderCapeGraphic(cape)}
                      </div>

                      <span className="text-[11px] font-bold text-white text-center mt-1 line-clamp-1">
                        {cape.name}
                      </span>
                      <span className="text-[9px] text-purple-300/70 font-mono uppercase">
                        {cape.source === 'custom' ? 'Custom PNG' : cape.rarity || 'Official'}
                      </span>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          </div>

          {/* Bottom Equipped Status */}
          <div className="mt-4 pt-3 border-t border-purple-500/20 flex items-center justify-between text-xs">
            <div className="flex flex-col">
              <span className="font-extrabold text-white">
                Equipped to: <span className="text-pink-400">{selectedAccount?.username || 'Player'}</span>
                {equippedCape ? (
                  <span className="text-purple-300 font-normal"> • {equippedCape.name}</span>
                ) : (
                  <span className="text-slate-400 font-normal"> • None</span>
                )}
              </span>
              <span className="text-[11px] text-purple-300/70 font-mono">
                {selectedAccount?.type === 'microsoft'
                  ? 'Microsoft Premium + VORTEX Cosmetic Layer Active'
                  : 'VORTEX Cosmetic Sync (Local & Compatible Servers)'}
              </span>
            </div>

            <div className={`flex items-center gap-1.5 font-bold text-[11px] px-3 py-1 rounded-full border ${
              capeSettings.enableCape && equippedCape
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                : 'text-slate-400 bg-white/5 border-white/10'
            }`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{capeSettings.enableCape && equippedCape ? 'Cape Sync Active' : 'Cape Hidden'}</span>
            </div>
          </div>
        </section>

        {/* Right Top & Bottom Panels (5 cols) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
          {/* Cape Visibility Preferences */}
          <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-purple-500/20 pb-2">
              <h2 className="text-xs font-black tracking-wider text-white uppercase flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-purple-400" />
                CAPE RENDER SETTINGS
              </h2>
              <span className="text-[10px] text-emerald-400 font-mono font-bold">AUTO-SYNCED</span>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              {[
                { key: 'enableCape', label: 'Enable In-Game Cape Rendering', desc: 'Master switch for custom & VORTEX capes' },
                { key: 'showInThirdPerson', label: 'Show Cape in Third Person (F5)', desc: 'Render cape behind player character' },
                { key: 'capeAnimation', label: 'Smooth Cape Physics & Sway', desc: 'Enable flowing wind motion while walking/flying' },
              ].map((pref) => {
                const active = !!(capeSettings as any)[pref.key];
                return (
                  <button
                    key={pref.key}
                    onClick={() => updateCapeSettings({ [pref.key]: !active })}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#171426]/70 hover:bg-[#1d1930] border border-purple-500/15 transition-all text-left"
                  >
                    <div>
                      <div className="font-bold text-white text-[11px]">{pref.label}</div>
                      <div className="text-[10px] text-slate-400">{pref.desc}</div>
                    </div>
                    <div className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${active ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'}`}>
                      <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Top-Up & Coin Shop */}
          <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-purple-500/20 pb-2">
              <h2 className="text-xs font-black tracking-wider text-white uppercase">TOP-UP & COIN SHOP</h2>
              <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
                <Coins className="w-3 h-3" />
                V-COIN TOP-UP
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {coinPacks.map((pack) => (
                <div
                  key={pack.name}
                  className={`relative flex flex-col items-center justify-between p-3 rounded-xl border text-center transition-all bg-[#171426]/70 ${
                    pack.bestValue
                      ? 'border-pink-500/60 shadow-[0_0_15px_rgba(236,72,153,0.25)]'
                      : 'border-purple-500/20 hover:border-purple-500/40'
                  }`}
                >
                  {pack.bestValue && (
                    <span className="absolute -top-2 bg-gradient-to-r from-emerald-500 to-green-600 text-black font-black text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                      BEST VALUE
                    </span>
                  )}

                  <span className="text-[11px] font-extrabold text-white mt-1">{pack.name}</span>
                  {pack.bonus ? (
                    <span className="text-[9px] text-pink-400 font-bold font-mono">
                      (+{pack.bonus} Bonus!)
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-500 font-mono">Standard Pack</span>
                  )}

                  <div className="w-9 h-9 my-2 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-400 p-0.5 shadow-md flex items-center justify-center">
                    <Coins className="w-4 h-4 text-black" />
                  </div>

                  <span className="text-xs font-black text-white font-mono mb-2">{pack.price}</span>

                  <button
                    onClick={() => setActiveTopUpModal(pack)}
                    className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] tracking-wider uppercase transition-all shadow-glow-green"
                  >
                    PURCHASE
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Cosmetics Loaded Multiplayer Preview Card */}
        </div>
      </div>
    </div>
  );
};
