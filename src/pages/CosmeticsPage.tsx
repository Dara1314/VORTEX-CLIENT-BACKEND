import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { SkinViewer3D } from '../components/SkinViewer3D';
import { Check, Upload, Sparkles, Shield, Coins, CheckCircle2 } from 'lucide-react';

export const CosmeticsPage: React.FC = () => {
  const {
    capes,
    equippedCape,
    equipCape,
    uploadCustomCape,
    selectedAccount,
    setActiveTopUpModal,
  } = useLauncherStore();

  const coinPacks = [
    { name: '1,000 V-Coins', coins: 1000, price: '$4.99', bestValue: false },
    { name: '2,500 V-Coins', coins: 2500, bonus: 250, price: '$9.99', bestValue: true },
    { name: '5,000 V-Coins', coins: 5000, bonus: 750, price: '$19.99', bestValue: false },
  ];

  // Helper to render high-fidelity cape preview graphics matching screenshot
  const renderCapeGraphic = (cape: any) => {
    if (cape.type === 'custom' && cape.previewUrl) {
      return (
        <img
          src={cape.previewUrl}
          alt={cape.name}
          className="w-full h-full object-contain rounded"
        />
      );
    }

    if (cape.id.includes('jing-hoy')) {
      return (
        <div className="w-full h-full rounded bg-[#0b2b1b] border border-amber-400/50 flex flex-col items-center justify-between py-1 px-0.5 relative overflow-hidden shadow-inner">
          <span className="text-[8px] font-black text-amber-300 font-mono tracking-widest">JING</span>
          <svg className="w-7 h-7 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M16 5C14 3 10 3 8 5C6 7 8 10 12 12C16 14 18 17 16 19C14 21 10 21 8 19" strokeLinecap="round" />
          </svg>
          <span className="text-[8px] font-black text-teal-300 font-mono tracking-widest">HOY</span>
        </div>
      );
    }

    if (cape.id.includes('vortex')) {
      return (
        <div className="w-full h-full rounded bg-gradient-to-tr from-purple-950 via-[#180a2b] to-black flex items-center justify-center relative overflow-hidden">
          {/* Swirling Vortex SVG */}
          <svg className="w-10 h-10 text-purple-400" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="40" stroke="url(#vortexGrad)" strokeWidth="6" strokeDasharray="180 50" />
            <circle cx="50" cy="50" r="26" stroke="#EC4899" strokeWidth="5" strokeDasharray="100 40" />
            <circle cx="50" cy="50" r="14" stroke="#FFF" strokeWidth="4" />
            <defs>
              <linearGradient id="vortexGrad" x1="0" y1="0" x2="100" y2="100">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 bg-radial-purple opacity-60"></div>
        </div>
      );
    }

    if (cape.id.includes('galaxy')) {
      return (
        <div className="w-full h-full rounded bg-gradient-to-tr from-indigo-950 via-purple-900 to-black flex items-center justify-center relative overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 via-purple-500 to-pink-400 blur-[2px] opacity-80"></div>
          <div className="absolute top-2 left-3 w-1 h-1 bg-white rounded-full"></div>
          <div className="absolute bottom-3 right-4 w-1 h-1 bg-cyan-300 rounded-full"></div>
          <div className="absolute top-5 right-2 w-1.5 h-1.5 bg-pink-300 rounded-full"></div>
        </div>
      );
    }

    if (cape.id.includes('neon-wings')) {
      return (
        <div className="w-full h-full rounded bg-[#0a0712] flex items-center justify-center relative overflow-hidden">
          {/* Neon Wings Silhouette */}
          <svg className="w-10 h-10" viewBox="0 0 40 40" fill="none">
            <path d="M8 24C12 14 18 10 20 8C22 10 28 14 32 24C28 26 24 22 20 20C16 22 12 26 8 24Z" stroke="#22C55E" strokeWidth="2" fill="rgba(34,197,94,0.15)" />
            <path d="M12 28C15 20 18 16 20 15C22 16 25 20 28 28" stroke="#EC4899" strokeWidth="1.5" />
          </svg>
        </div>
      );
    }

    // Shadow Cape
    return (
      <div className="w-full h-full rounded bg-gradient-to-b from-stone-900 to-black flex items-center justify-center relative overflow-hidden">
        <div className="w-7 h-10 rounded-sm bg-gradient-to-b from-purple-950/60 to-black border border-white/10 shadow-lg"></div>
      </div>
    );
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Top Main Grid Layout */}
      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Left Panel: Cape System & Preview (7 cols) */}
        <section className="col-span-7 bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between shadow-2xl">
          <div>
            <div className="flex items-center justify-between border-b border-purple-500/20 pb-3 mb-4">
              <div>
                <h2 className="text-xs font-black tracking-wider text-white uppercase">CAPE SYSTEM & PREVIEW</h2>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-xs font-bold text-purple-300 border-b-2 border-purple-500 pb-1">
                    My Capes
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-purple-300/70">Equipped</span>
            </div>

            {/* 3D Model + Grid of Capes */}
            <div className="grid grid-cols-12 gap-4 items-center">
              {/* 3D Skin Viewer showing Back with Cape */}
              <div className="col-span-5 flex justify-center">
                <SkinViewer3D
                  skinUrl={selectedAccount?.skinUrl || 'https://mc-heads.net/skin/Brendan'}
                  capeUrl={equippedCape?.textureUrl}
                  width={200}
                  height={280}
                  showBackDefault={true}
                />
              </div>

              {/* Capes Grid */}
              <div className="col-span-7 grid grid-cols-2 gap-3">
                {capes.map((cape) => {
                  const isEquipped = equippedCape?.id === cape.id;

                  return (
                    <div
                      key={cape.id}
                      onClick={() => equipCape(cape.id)}
                      className={`relative flex flex-col items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer group ${
                        isEquipped
                          ? 'bg-purple-950/60 border-purple-500 shadow-glow-purple scale-[1.02]'
                          : 'bg-[#181628]/60 border-purple-500/15 hover:border-purple-500/50 hover:bg-[#1e1b33]'
                      }`}
                    >
                      {/* Active Checkmark Pill */}
                      {isEquipped && (
                        <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-glow-green z-10">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}

                      {/* Cape Visual Display */}
                      <div className="w-16 h-20 rounded-lg overflow-hidden border border-purple-400/30 p-1 my-1 shadow-inner bg-[#0f0d19]">
                        {renderCapeGraphic(cape)}
                      </div>

                      <span className="text-[11px] font-bold text-white text-center mt-1">
                        {cape.name}
                      </span>
                    </div>
                  );
                })}

                {/* Custom Cape Upload Card */}
                <div
                  onClick={uploadCustomCape}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-purple-500/40 hover:border-pink-500 bg-[#161424]/40 hover:bg-purple-900/20 transition-all cursor-pointer group min-h-[110px]"
                >
                  <div className="w-8 h-8 rounded-full bg-purple-950 border border-purple-500/40 flex items-center justify-center text-purple-300 group-hover:text-pink-400 group-hover:scale-110 transition-transform mb-1.5">
                    <Upload className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black tracking-wider text-slate-300 group-hover:text-white uppercase">
                    CUSTOM CAPE
                  </span>
                  <span className="text-[9px] text-purple-400/70 font-mono">.PNG Upload</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Equipped Status */}
          <div className="mt-4 pt-3 border-t border-purple-500/20 flex items-center justify-between text-xs">
            <div className="flex flex-col">
              <span className="font-extrabold text-white">
                Equipped to: <span className="text-pink-400">{selectedAccount?.username || 'Brendan'}</span>
              </span>
              <span className="text-[11px] text-purple-300/70 font-mono">
                (Visible in all multiplayer servers)
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px] bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Multiplayer Sync Active</span>
            </div>
          </div>
        </section>

        {/* Right Top & Bottom Panels (5 cols) */}
        <div className="col-span-5 flex flex-col gap-6">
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

                  {/* Coin Graphic */}
                  <div className="w-10 h-10 my-2 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-400 p-0.5 shadow-md flex items-center justify-center">
                    <Coins className="w-5 h-5 text-black" />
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
          <section className="relative rounded-2xl border border-purple-500/30 overflow-hidden bg-cover bg-center shadow-2xl p-4 flex flex-col justify-between min-h-[190px]"
            style={{
              backgroundImage: 'linear-gradient(to bottom, rgba(11,11,16,0.6), rgba(11,11,16,0.92)), url("./src/assets/vortex-mod-menu.jpg")',
              backgroundColor: '#0c0b14',
            }}
          >
            <div>
              <h3 className="font-extrabold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                COSMETICS LOADED!
              </h3>
            </div>

            {/* In-Game Chat Overlay Preview */}
            <div className="bg-black/75 border border-purple-500/30 rounded-lg p-2 font-mono text-[10px] text-purple-200 backdrop-blur-sm my-2">
              <span className="text-pink-400 font-bold">[Vortex Client]</span> Player <span className="text-white font-bold">{selectedAccount?.username || 'Brendan'}</span> has joined the game, wearing the <span className="text-purple-300 font-bold">{equippedCape?.name || 'Vortex Cape'}</span>!
            </div>

            {/* Bottom Status Badge */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black tracking-wider uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                SHOW CAPE IN MULTIPLAYER GAMEPLAY - ACTIVE
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
