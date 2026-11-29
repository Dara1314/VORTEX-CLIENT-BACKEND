import React from 'react';
import {
  Home,
  Tv,
  Layers,
  Box,
  Sparkles,
  Server,
  Image,
  ShoppingCart,
  Settings,
} from 'lucide-react';
import { useLauncherStore } from '../store/useLauncherStore';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab } = useLauncherStore();

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'title-screen', label: 'Title Screen (2.0)', icon: Tv },
    { id: 'versions', label: 'Versions', icon: Layers },
    { id: 'mods', label: 'Mod Manager', icon: Box },
    { id: 'cosmetics', label: 'Cosmetics', icon: Sparkles },
    { id: 'servers', label: 'Servers', icon: Server },
    { id: 'screenshots', label: 'Screenshots', icon: Image },
    { id: 'store', label: 'Store', icon: ShoppingCart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <aside className="w-56 bg-[#0B0B10]/95 border-r border-purple-500/20 flex flex-col justify-between p-3 select-none backdrop-blur-md">
      <div className="flex flex-col gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group relative ${
                isActive
                  ? 'bg-gradient-to-r from-purple-900/60 to-pink-900/30 text-white border border-purple-500/50 shadow-glow-purple'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-pink-400' : 'text-slate-400 group-hover:text-purple-300'
                }`}
              />
              <span className="tracking-wide">{item.label}</span>
              {isActive && (
                <div className="absolute right-2.5 w-1.5 h-1.5 rounded-full bg-pink-400 shadow-[0_0_8px_#EC4899]"></div>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Launcher Status */}
      <div className="bg-[#141220]/80 border border-purple-500/20 rounded-xl p-3 flex flex-col gap-1.5 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Network</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Online
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
          <span>Minecraft</span>
          <span>1.21.4 Fabric</span>
        </div>
      </div>
    </aside>
  );
};
