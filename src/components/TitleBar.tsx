import React from 'react';
import { Minus, Square, X, Coins } from 'lucide-react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import logoUrl from '../assets/logo.png';

export const TitleBar: React.FC = () => {
  const { vCoins, selectedAccount, setAccountModalOpen, setActiveTopUpModal } = useLauncherStore();
  const api = getAPI();

  const handleMinimize = () => api.windowControl('minimize');
  const handleMaximize = () => api.windowControl('maximize');
  const handleClose = () => api.windowControl('close');

  const openTopUp = () => {
    setActiveTopUpModal({
      name: '2,500 V-Coins',
      coins: 2500,
      bonus: 250,
      price: '$9.99',
    });
  };

  return (
    <header className="h-12 w-full bg-[#0B0A0E]/95 border-b border-red-500/25 flex items-center justify-between px-4 select-none z-50 backdrop-blur-md"
      style={{ WebkitAppRegion: 'drag' } as any}>
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg overflow-hidden border border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.4)] flex items-center justify-center bg-[#181014]/90">
          <img src={logoUrl} alt="VORTEX CLIENT" className="w-full h-full object-cover" />
        </div>
        <span className="font-extrabold tracking-wider text-sm bg-gradient-to-r from-red-400 via-rose-300 to-white bg-clip-text text-transparent">
          VORTEX CLIENT
        </span>
        <span className="text-[10px] bg-red-950/80 text-red-300 font-mono px-2 py-0.5 rounded-full border border-red-500/30">
          v1.21.4
        </span>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as any}>
        {/* V-Coin Pill */}
        <button
          onClick={openTopUp}
          className="flex items-center gap-2 bg-[#1A1116] hover:bg-[#251520] border border-red-500/40 hover:border-red-400 px-3 py-1 rounded-full text-xs font-bold text-red-200 transition-all shadow-[0_0_12px_rgba(239,68,68,0.25)] group"
          title="Click to Top-Up V-Coins"
        >
          <div className="w-4 h-4 rounded-full bg-gradient-to-r from-red-600 to-rose-500 flex items-center justify-center text-white shadow-[0_0_8px_rgba(239,68,68,0.6)]">
            <Coins className="w-2.5 h-2.5 text-white" />
          </div>
          <span className="font-mono">{vCoins.toLocaleString()} V-COINS</span>
          <span className="text-[10px] text-red-400 font-bold group-hover:scale-110 transition-transform">+</span>
        </button>

        {/* User Profile Pill */}
        <button
          onClick={() => setAccountModalOpen(true)}
          className="flex items-center gap-2.5 bg-[#171015] hover:bg-[#24151F] border border-red-500/30 px-3 py-1 rounded-full transition-all group"
          title="Switch Account"
        >
          <div className="relative w-6 h-6 rounded-md overflow-hidden bg-red-950 border border-red-400/40">
            <img
              src={selectedAccount?.avatarUrl || 'https://mc-heads.net/avatar/Brendan'}
              alt="Avatar"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://mc-heads.net/avatar/MHF_Steve';
              }}
            />
            <div className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 border border-[#0B0A0E]"></div>
          </div>
          <span className="text-xs font-bold text-slate-200 group-hover:text-white max-w-[90px] truncate">
            {selectedAccount?.username || 'Dara'}
          </span>
        </button>

        {/* Window Controls */}
        <div className="flex items-center ml-2 border-l border-red-500/20 pl-2">
          <button
            onClick={handleMinimize}
            className="p-1.5 hover:bg-white/10 rounded-md text-slate-400 hover:text-white transition-colors"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleMaximize}
            className="p-1.5 hover:bg-white/10 rounded-md text-slate-400 hover:text-white transition-colors"
            title="Maximize"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={handleClose}
            className="p-1.5 hover:bg-red-600 rounded-md text-slate-400 hover:text-white transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
