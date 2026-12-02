import React, { useEffect, useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { Play, Globe, ShoppingCart, Settings, Power, Coins, Grid, Box, BookOpen, Sliders, Plus } from 'lucide-react';
import cockpitBg from '../assets/cockpit-angkor-menu.jpg';

export const TitleScreenPage: React.FC = () => {
  const { vCoins, launchGame, setActiveTab, setActiveTopUpModal, isLaunching, gameRunning } = useLauncherStore();
  const api = getAPI();

  // Floating crimson & rose ember particles
  const [petals, setPetals] = useState<Array<{ id: number; left: number; top: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const generated = Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: -10 - Math.random() * 20,
      delay: Math.random() * 6,
      duration: 5 + Math.random() * 7,
    }));
    setPetals(generated);
  }, []);

  const handleQuit = () => {
    api.windowControl('close');
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden select-none bg-[#0B0A0E]">
      {/* Background Cockpit & Angkor Wat Image (Red Atmosphere) */}
      <img
        src={cockpitBg}
        alt="Vortex Cockpit Angkor Wat Red Edition"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0"
      />
      {/* Subtle crimson vignette/contrast overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-red-950/20 pointer-events-none z-0" />

      {/* Floating Crimson Embers / Cherry Petals */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {petals.map((p) => (
          <div
            key={p.id}
            className="absolute w-2.5 h-3.5 bg-red-400/80 rounded-full blur-[0.4px] animate-petal-fall shadow-[0_0_8px_rgba(239,68,68,0.7)]"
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
        {/* Top-Left Glowing Logo Badge */}
        <div className="flex flex-col bg-[#140A0E]/75 backdrop-blur-md px-4 py-2 rounded-2xl border border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.35)]">
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-wider drop-shadow-[0_0_25px_rgba(239,68,68,0.95)]">
            VORTEX CLIENT
          </h1>
          <span className="text-[11px] font-mono text-red-200/90 tracking-widest mt-0.5">
            CRIMSON RED EDITION • V1.21.4
          </span>
        </div>

        {/* Top-Right Control Bar */}
        <div className="flex items-center gap-3">
          {/* Navigation Icon Buttons */}
          <div className="flex items-center gap-1.5 bg-[#140A0E]/85 border border-red-500/40 p-1.5 rounded-xl backdrop-blur-md shadow-lg">
            <button
              onClick={() => setActiveTab('versions')}
              className="p-2 rounded-lg text-red-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Versions & Instances"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('mods')}
              className="p-2 rounded-lg text-red-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Mods & Fabric"
            >
              <Box className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('cosmetics')}
              className="p-2 rounded-lg text-red-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Capes & Cosmetics"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className="p-2 rounded-lg text-red-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Client Settings"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>

          {/* V-Coin Pill with Wallet & Direct Top-Up Action */}
          <div className="flex items-center gap-1.5 bg-[#140A0E]/90 border border-red-500/50 p-1 rounded-xl shadow-[0_0_20px_rgba(239,68,68,0.4)] backdrop-blur-md">
            <button
              onClick={() => setActiveTab('store')}
              className="flex items-center gap-2 hover:bg-white/10 px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-all group"
              title="Open VORTEX Store & Wallet"
            >
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white text-[12px] font-black shadow-[0_0_12px_rgba(239,68,68,0.9)] animate-pulse">
                ◉
              </div>
              <span className="font-mono tracking-wide font-black">{vCoins.toLocaleString()} V-COINS</span>
            </button>
            <button
              onClick={() => setActiveTopUpModal({})}
              className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white transition-all shadow-[0_0_12px_rgba(239,68,68,0.7)] hover:scale-105 active:scale-95"
              title="Top Up VORTEX Coins (Bakong KHQR)"
            >
              <Plus className="w-4 h-4 font-bold" />
            </button>
          </div>
        </div>
      </div>

      {/* CENTER-LEFT: Six Dark Translucent Curved Menu Buttons (Crimson Red Theme) */}
      <div className="relative z-20 flex flex-col gap-2.5 max-w-xs my-auto">
        {[
          { label: 'SINGLEPLAYER', action: () => launchGame(), icon: Play },
          { label: 'MULTIPLAYER', action: () => setActiveTab('servers'), icon: Globe },
          { label: 'TOP UP', action: () => setActiveTopUpModal({}), icon: Coins, isTopUp: true },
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
              className={`relative group w-64 px-5 py-3 rounded-2xl border text-left transition-all duration-300 backdrop-blur-md shadow-lg flex items-center justify-between ${
                btn.isTopUp
                  ? 'bg-[#220B10]/90 hover:bg-[#300E16]/95 border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.45)] hover:shadow-[0_0_25px_rgba(239,68,68,0.7)] hover:scale-[1.03] active:scale-[0.98]'
                  : 'bg-[#120B0F]/85 hover:bg-[#201017]/90 border-red-500/40 hover:border-red-400 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {btn.isTopUp ? (
                  <span className="text-red-400 text-sm animate-ping">◉</span>
                ) : null}
                <span className={`font-black text-xs tracking-wider uppercase transition-colors ${
                  btn.isTopUp ? 'text-red-200 group-hover:text-white' : 'text-slate-100 group-hover:text-white'
                }`}>
                  {btn.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {btn.isTopUp && (
                  <span className="text-red-400 text-xs font-black mr-0.5">+</span>
                )}
                <Icon className={`w-4 h-4 transition-all group-hover:translate-x-1 ${
                  btn.isTopUp ? 'text-red-400 group-hover:text-red-200' : 'text-red-400 group-hover:text-red-300'
                }`} />
              </div>
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-red-600/10 to-rose-600/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </button>
          );
        })}
      </div>

      {/* BOTTOM FOOTER */}
      <div className="relative z-20 flex items-end justify-between pt-4">
        {/* Bottom-Left Title & Subtitle */}
        <div className="flex items-center gap-3 bg-[#140A0E]/65 backdrop-blur-md px-4 py-2.5 rounded-xl border border-red-500/25">
          <div className="w-1.5 h-10 bg-gradient-to-b from-red-500 to-rose-600 rounded-full shadow-[0_0_12px_#EF4444]" />
          <div className="flex flex-col">
            <h2 className="text-xl font-black text-white tracking-wide uppercase drop-shadow-md">
              PERFECT BLOSSOM
            </h2>
            <p className="text-[11px] text-red-200/90 font-medium">
              A living cherry grove world behind your menu
            </p>
          </div>
        </div>

        {/* Bottom-Right Signature */}
        <div className="flex flex-col items-end text-right bg-[#140A0E]/65 backdrop-blur-md px-4 py-2.5 rounded-xl border border-red-500/25">
          <span className="text-sm font-black tracking-wider text-white uppercase drop-shadow-md">
            VORTEX CLIENT
          </span>
          <span className="text-[11px] font-extrabold tracking-widest text-red-400 font-mono drop-shadow-[0_0_10px_rgba(239,68,68,0.85)]">
            CRIMSON RED UPDATE
          </span>
        </div>
      </div>
    </div>
  );
};
