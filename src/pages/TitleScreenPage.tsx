import React, { useEffect, useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { Play, Globe, ShoppingCart, Settings, Power, Coins, Grid, Box, BookOpen, Sliders } from 'lucide-react';

export const TitleScreenPage: React.FC = () => {
  const { vCoins, launchGame, setActiveTab, isLaunching, gameRunning, addToast } = useLauncherStore();
  const api = getAPI();

  // Floating petals animation particles
  const [petals, setPetals] = useState<Array<{ id: number; left: number; top: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const generated = Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: -10 - Math.random() * 20,
      delay: Math.random() * 5,
      duration: 6 + Math.random() * 6,
    }));
    setPetals(generated);
  }, []);

  const handleQuit = () => {
    api.windowControl('close');
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 overflow-hidden select-none bg-[#0B0B10]">
      {/* Background Cherry Grove Image */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-700"
        style={{
          backgroundImage: 'url("./src/assets/vortex-title-screen-2.0.jpg")',
          backgroundColor: '#0c0a15',
        }}
      >
        {/* Subtle dark gradient overlay for UI contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30"></div>
      </div>

      {/* Falling Cherry Blossom Petals */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {petals.map((p) => (
          <div
            key={p.id}
            className="absolute w-2.5 h-3 bg-pink-300/80 rounded-full blur-[0.5px] animate-petal-fall"
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              transform: 'rotate(25deg)',
            }}
          />
        ))}
      </div>

      {/* TOP HEADER */}
      <div className="relative z-20 flex items-start justify-between">
        {/* Top-Left Glowing Logo */}
        <div className="flex flex-col">
          <h1 className="text-4xl font-black text-white tracking-wider drop-shadow-[0_0_25px_rgba(168,85,247,0.85)]">
            VORTEX CLIENT
          </h1>
          <span className="text-[11px] font-mono text-purple-300/80 tracking-widest mt-0.5">
            CHERRY GROVE EDITION • V1.21.4
          </span>
        </div>

        {/* Top-Right Control Bar */}
        <div className="flex items-center gap-2.5">
          {/* 4 Icon Buttons */}
          <div className="flex items-center gap-1.5 bg-[#12101C]/80 border border-purple-500/30 p-1.5 rounded-xl backdrop-blur-md">
            <button
              onClick={() => setActiveTab('versions')}
              className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Versions"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('mods')}
              className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Mods"
            >
              <Box className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('cosmetics')}
              className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Cosmetics"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Settings"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>

          {/* V-Coin Pill */}
          <button
            onClick={() => setActiveTab('store')}
            className="flex items-center gap-2 bg-[#12101C]/90 hover:bg-[#1a1728] border border-purple-500/40 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-glow-purple backdrop-blur-md group"
          >
            <div className="w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center text-white text-[10px] font-bold">
              V
            </div>
            <span>{vCoins.toLocaleString()} V-Coins</span>
            <span className="text-pink-400 font-extrabold group-hover:scale-110 transition-transform">+</span>
          </button>
        </div>
      </div>

      {/* CENTER-LEFT: Five Dark Translucent Hexagonal Buttons */}
      <div className="relative z-20 flex flex-col gap-3 max-w-xs mt-6">
        {[
          { label: 'SINGLEPLAYER', action: () => launchGame(), icon: Play },
          { label: 'MULTIPLAYER', action: () => setActiveTab('servers'), icon: Globe },
          { label: 'STORE', action: () => setActiveTab('store'), icon: ShoppingCart },
          { label: 'OPTIONS', action: () => setActiveTab('settings'), icon: Settings },
          { label: 'QUIT GAME', action: handleQuit, icon: Power },
        ].map((btn) => {
          const Icon = btn.icon;

          return (
            <button
              key={btn.label}
              onClick={btn.action}
              disabled={btn.label === 'SINGLEPLAYER' && (isLaunching || gameRunning)}
              className="relative group w-64 px-6 py-3.5 rounded-xl bg-[#12101C]/80 hover:bg-purple-950/80 border border-purple-500/40 hover:border-pink-500 text-left transition-all duration-300 backdrop-blur-md shadow-lg flex items-center justify-between"
            >
              <span className="font-black text-xs tracking-widest text-slate-100 group-hover:text-white uppercase transition-colors">
                {btn.label}
              </span>
              <Icon className="w-4 h-4 text-purple-400 group-hover:text-pink-400 group-hover:translate-x-1 transition-all" />
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
            </button>
          );
        })}
      </div>

      {/* BOTTOM FOOTER */}
      <div className="relative z-20 flex items-end justify-between pt-6">
        {/* Bottom-Left Title & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-12 bg-purple-500 rounded-full shadow-[0_0_12px_#A855F7]"></div>
          <div className="flex flex-col">
            <h2 className="text-2xl font-black text-white tracking-wide uppercase drop-shadow-md">
              PERFECT BLOSSOM
            </h2>
            <p className="text-xs text-purple-200/80 font-medium">
              A living cherry grove world behind your menu
            </p>
          </div>
        </div>

        {/* Bottom-Right Signature */}
        <div className="flex flex-col items-end text-right">
          <span className="text-base font-black tracking-wider text-white uppercase drop-shadow-md">
            VORTEX CLIENT
          </span>
          <span className="text-xs font-extrabold tracking-widest text-pink-400 font-mono drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]">
            2.0 THE MENU UPDATE
          </span>
        </div>
      </div>
    </div>
  );
};
