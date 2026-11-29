import React from 'react';
import { Minus, Square, X, Bell, Coins } from 'lucide-react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';

export const TitleBar: React.FC = () => {
  const { vCoins, selectedAccount, setAccountModalOpen, setActiveTopUpModal, addToast } = useLauncherStore();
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
    <header className="h-12 w-full bg-[#0B0B10]/95 border-b border-purple-500/20 flex items-center justify-between px-4 select-none z-50 backdrop-blur-md"
      style={{ WebkitAppRegion: 'drag' } as any}>
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-pink-500 p-0.5 shadow-glow-purple flex items-center justify-center">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 22h20L12 2zm0 4.5l6.5 13H5.5L12 6.5z" />
          </svg>
        </div>
        <span className="font-extrabold tracking-wider text-sm bg-gradient-to-r from-purple-300 via-pink-300 to-white bg-clip-text text-transparent">
          VORTEX CLIENT
        </span>
        <span className="text-[10px] bg-purple-950/80 text-purple-300 font-mono px-2 py-0.5 rounded-full border border-purple-500/30">
          v1.21.4
        </span>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as any}>
        {/* V-Coin Pill */}
        <button
          onClick={openTopUp}
          className="flex items-center gap-2 bg-[#171424] hover:bg-[#201b33] border border-amber-500/30 hover:border-amber-400 px-3 py-1 rounded-full text-xs font-bold text-amber-300 transition-all shadow-sm group"
          title="Click to Top-Up V-Coins"
        >
          <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center text-[#0B0B10] shadow-glow-purple">
            <Coins className="w-2.5 h-2.5 text-black" />
          </div>
          <span>{vCoins.toLocaleString()} V-COINS</span>
          <span className="text-[10px] text-emerald-400 font-semibold group-hover:scale-110 transition-transform">+</span>
        </button>

        {/* User Profile Pill */}
        <button
          onClick={() => setAccountModalOpen(true)}
          className="flex items-center gap-2.5 bg-[#141220] hover:bg-[#1c1830] border border-purple-500/30 px-3 py-1 rounded-full transition-all group"
          title="Switch Account"
        >
          <div className="relative w-6 h-6 rounded-md overflow-hidden bg-purple-950 border border-purple-400/40">
            <img
              src={selectedAccount?.avatarUrl || 'https://mc-heads.net/avatar/Brendan'}
              alt="Avatar"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://mc-heads.net/avatar/MHF_Steve';
              }}
            />
            <div className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 border border-[#0B0B10]"></div>
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs font-bold text-white leading-tight">
              {selectedAccount?.username || 'Brendan'}
            </span>
            <span className="text-[9px] font-mono text-purple-400/80 leading-tight">
              {selectedAccount?.tag || 'BREND4N'}
            </span>
          </div>
        </button>

        {/* Notifications */}
        <button
          onClick={() => addToast('info', 'Notifications', 'Vortex Client 1.21.4 Winter Update is live! All cosmetics synchronized.')}
          className="w-7 h-7 rounded-lg bg-[#141220] hover:bg-purple-900/30 border border-purple-500/20 flex items-center justify-center text-purple-300 hover:text-white transition-colors"
          title="Notifications"
        >
          <Bell className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-purple-500/20 mx-1"></div>

        {/* Window Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleMinimize}
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleMaximize}
            className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Maximize"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={handleClose}
            className="w-7 h-7 rounded-md hover:bg-red-500/80 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
