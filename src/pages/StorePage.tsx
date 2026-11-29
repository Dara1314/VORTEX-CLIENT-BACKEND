import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { ShoppingCart, Coins, Sparkles, Check, ArrowRight, ShieldCheck } from 'lucide-react';

export const StorePage: React.FC = () => {
  const { vCoins, wallet, setActiveTopUpModal, buyStoreItem, setActiveTab, addToast } = useLauncherStore();

  const topUpPacks = [
    { id: 'pack-1k', name: '1,000 V-Coins', coins: 1000, price: '$4.99', bonus: 0, tag: 'Starter' },
    { id: 'pack-2.5k', name: '2,500 V-Coins', coins: 2500, price: '$9.99', bonus: 250, tag: 'Best Value' },
    { id: 'pack-5k', name: '5,000 V-Coins', coins: 5000, price: '$19.99', bonus: 750, tag: 'Popular' },
    { id: 'pack-10k', name: '10,000 V-Coins', coins: 10000, price: '$39.99', bonus: 2000, tag: 'Ultimate' },
  ];

  const featuredItems = [
    {
      id: 'item-nebula-wings',
      name: 'Nebula Wings',
      category: 'Cosmetics',
      price: 1500,
      rarity: 'Mythic',
      image: 'https://assets.vortexclient.net/capes/neon-wings.png',
      desc: 'Animated celestial wings with dynamic particle trails and multiplayer synchronization.',
    },
    {
      id: 'item-vortex-cape',
      name: 'Vortex Cape',
      category: 'Capes',
      price: 1200,
      rarity: 'Legendary',
      image: 'https://assets.vortexclient.net/capes/vortex-animated.png',
      desc: 'Exclusive glowing obsidian vortex cape with pulsing aura. Active in all servers.',
    },
    {
      id: 'item-chroma-username',
      name: 'Chroma Username',
      category: 'Profile',
      price: 800,
      rarity: 'Epic',
      image: 'https://assets.vortexclient.net/capes/galaxy.png',
      desc: 'Dynamic RGB gradient animation across your in-game nametag and launcher badges.',
    },
    {
      id: 'item-dark-lord-pack',
      name: 'Dark Lord Skin Pack',
      category: 'Skins',
      price: 3000,
      rarity: 'Legendary',
      image: 'https://assets.vortexclient.net/capes/shadow.png',
      desc: '4 high-definition 128x128 dark fantasy skins with custom glowing eye overlays.',
    },
  ];

  const handlePurchaseItem = async (item: any) => {
    const isOwned = wallet?.ownedItems?.includes(item.id);
    if (isOwned) {
      setActiveTab('cosmetics');
      addToast('info', 'Item Owned', 'Opening Cosmetics studio to equip your item.');
      return;
    }

    await buyStoreItem(item);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Top Banner: V-COIN TOP-UP */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-3xl p-6 backdrop-blur-md shadow-2xl">
        <div className="flex items-center justify-between mb-4 border-b border-purple-500/20 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-black font-extrabold shadow-glow-purple">
              <Coins className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white tracking-wider uppercase">V-COIN TOP-UP STORE</h2>
              <span className="text-[11px] text-purple-300/70 font-mono">
                Current Balance: <strong className="text-amber-400">{vCoins.toLocaleString()} V-Coins</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full font-mono">
            <ShieldCheck className="w-4 h-4" />
            <span>Instant KHQR / ABA / Card Delivery</span>
          </div>
        </div>

        {/* 4 Packs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {topUpPacks.map((pack) => (
            <div
              key={pack.id}
              className={`relative flex flex-col items-center justify-between p-4 rounded-2xl border transition-all bg-[#171428]/80 group hover:scale-[1.02] ${
                pack.tag === 'Best Value'
                  ? 'border-pink-500/60 shadow-[0_0_20px_rgba(236,72,153,0.3)]'
                  : 'border-purple-500/20 hover:border-purple-500/50'
              }`}
            >
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 ${
                pack.tag === 'Best Value'
                  ? 'bg-gradient-to-r from-emerald-400 to-green-500 text-black shadow-glow-green'
                  : 'bg-purple-900/40 text-purple-300'
              }`}>
                {pack.tag}
              </span>

              <h3 className="font-black text-sm text-white mt-1">{pack.name}</h3>
              {pack.bonus > 0 ? (
                <span className="text-[11px] text-pink-400 font-bold font-mono">
                  +{pack.bonus.toLocaleString()} Bonus Coins!
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 font-mono">Standard Coins</span>
              )}

              {/* Coin visual */}
              <div className="w-14 h-14 my-3 rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-200 p-0.5 shadow-lg flex items-center justify-center">
                <Coins className="w-7 h-7 text-black stroke-[2.5]" />
              </div>

              <span className="text-base font-black text-emerald-400 font-mono mb-3">{pack.price}</span>

              <button
                onClick={() => setActiveTopUpModal(pack)}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider transition-all shadow-glow-green"
              >
                PURCHASE
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Grid: FEATURED STORE ITEMS */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <h2 className="text-sm font-black text-white tracking-wider uppercase">FEATURED STORE ITEMS</h2>
          </div>
          <span className="text-xs text-purple-300/70 font-mono">Unlock permanently across your account</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredItems.map((item) => {
            const isOwned = wallet?.ownedItems?.includes(item.id);

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between p-4 rounded-2xl border transition-all bg-[#12101C]/85 backdrop-blur-md group hover:border-purple-500/60 ${
                  isOwned ? 'border-emerald-500/40' : 'border-purple-500/20'
                }`}
              >
                <div>
                  <div className="relative aspect-video rounded-xl bg-gradient-to-tr from-purple-950 via-[#181428] to-pink-950/40 p-2 border border-purple-500/20 flex items-center justify-center mb-3 overflow-hidden shadow-inner">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-20 object-cover rounded-lg shadow-md group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute top-2 left-2 text-[9px] bg-purple-900/80 text-purple-300 px-2 py-0.5 rounded-full font-mono uppercase font-bold border border-purple-500/30">
                      {item.rarity}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-sm text-white">{item.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-purple-500/15 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-400 font-mono">
                    <Coins className="w-3.5 h-3.5" />
                    <span>{item.price.toLocaleString()}</span>
                  </div>

                  <button
                    onClick={() => handlePurchaseItem(item)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                      isOwned
                        ? 'bg-purple-900/40 text-purple-300 border border-purple-500/40 hover:bg-purple-900/70 hover:text-white'
                        : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-glow-purple'
                    }`}
                  >
                    {isOwned ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Equip</span>
                      </>
                    ) : (
                      <>
                        <span>Buy with Coins</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
