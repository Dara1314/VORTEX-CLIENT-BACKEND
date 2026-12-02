import React from 'react';
import {
  Home,
  Layers,
  Cpu,
  Box,
  Palette,
  Flame,
  PackageOpen,
  Plug,
  Database,
  Server,
  Sparkles,
  Image,
  ShoppingCart,
  Settings,
  Coins,
} from 'lucide-react';
import { useLauncherStore } from '../store/useLauncherStore';
import { LauncherNavTab } from '../types/launcher';
import { TRANSLATIONS } from '../i18n/translations';

interface NavSection {
  title?: string;
  items: {
    id: LauncherNavTab | 'topup';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
  }[];
}

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, setActiveTopUpModal, language, setLanguage } = useLauncherStore();
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const sections: NavSection[] = [
    {
      title: t['sec.main'],
      items: [
        { id: 'home', label: t['nav.home'], icon: Home, color: 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]' },
        { id: 'fabric', label: t['nav.fabric'], icon: Cpu, color: 'text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.65)]' },
        { id: 'versions', label: t['nav.versions'], icon: Layers, color: 'text-fuchsia-400 drop-shadow-[0_0_6px_rgba(232,121,249,0.55)]' },
        { id: 'store', label: t['nav.store'], icon: ShoppingCart, color: 'text-orange-400 drop-shadow-[0_0_6px_rgba(251,146,60,0.55)]' },
        { id: 'topup', label: t['nav.topup'], icon: Coins, color: 'text-yellow-300 drop-shadow-[0_0_6px_rgba(253,224,71,0.65)]' },
      ],
    },
    {
      title: t['sec.modrinth'],
      items: [
        { id: 'mods', label: t['nav.mods'], icon: Box, color: 'text-purple-400 drop-shadow-[0_0_6px_rgba(192,132,252,0.6)]' },
        { id: 'resourcepacks', label: t['nav.resourcepacks'], icon: Palette, color: 'text-pink-400 drop-shadow-[0_0_6px_rgba(244,114,182,0.6)]' },
        { id: 'shaders', label: t['nav.shaders'], icon: Flame, color: 'text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.75)]' },
        { id: 'modpacks', label: t['nav.modpacks'], icon: PackageOpen, color: 'text-orange-300 drop-shadow-[0_0_6px_rgba(253,186,116,0.55)]' },
        { id: 'plugins', label: t['nav.plugins'], icon: Plug, color: 'text-sky-400 drop-shadow-[0_0_6px_rgba(56,189,248,0.65)]' },
        { id: 'datapacks', label: t['nav.datapacks'], icon: Database, color: 'text-cyan-400 drop-shadow-[0_0_6px_rgba(34,211,238,0.6)]' },
        { id: 'servers', label: t['nav.servers'], icon: Server, color: 'text-indigo-400 drop-shadow-[0_0_6px_rgba(129,140,248,0.6)]' },
      ],
    },
    {
      title: t['sec.launcher'],
      items: [
        { id: 'cosmetics', label: t['nav.cosmetics'], icon: Sparkles, color: 'text-amber-300 drop-shadow-[0_0_6px_rgba(252,211,77,0.65)]' },
        { id: 'screenshots', label: t['nav.screenshots'], icon: Image, color: 'text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]' },
        { id: 'settings', label: t['nav.settings'], icon: Settings, color: 'text-slate-200 drop-shadow-[0_0_6px_rgba(226,232,240,0.45)]' },
      ],
    },
  ];

  return (
    <aside className="w-56 bg-[#0B0A0E]/95 border-r border-red-500/25 flex flex-col justify-between p-3 select-none backdrop-blur-md h-full">
      {/* Scrollable Nav Items */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-4">
        {sections.map((sec, secIdx) => (
          <div key={secIdx} className="flex flex-col gap-1">
            {sec.title && (
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400/60 px-3 py-1">
                {sec.title}
              </span>
            )}

            {sec.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'topup') {
                      setActiveTopUpModal(true);
                    } else {
                      setActiveTab(item.id as LauncherNavTab);
                    }
                  }}
                  className={`flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 group relative ${
                    isActive
                      ? 'bg-gradient-to-r from-red-950/80 to-red-900/40 text-white border border-red-500/60 shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={`./assets/nav/${item.id}.png`}
                      alt={item.label}
                      className={`w-5 h-5 flex-shrink-0 object-contain transition-all duration-300 group-hover:scale-125 group-hover:-rotate-6 ${
                        isActive ? 'scale-110 drop-shadow-[0_0_8px_rgba(239,68,68,0.65)]' : ''
                      }`}
                    />
                    <span className="tracking-wide truncate">{item.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Launcher Status & Language Switcher */}
      <div className="bg-[#140F12]/80 border border-red-500/20 rounded-xl p-3 flex flex-col gap-2 text-[11px] mt-2 flex-shrink-0">
        <div className="flex items-center justify-between gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
          <button
            onClick={() => setLanguage('en')}
            className={`flex-1 py-1 rounded-md text-[10px] font-bold transition-all ${
              language === 'en' ? 'bg-red-600/80 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage('km')}
            className={`flex-1 py-1 rounded-md text-[10px] font-bold transition-all ${
              language === 'km' ? 'bg-red-600/80 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            ខ្មែរ
          </button>
        </div>
        <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
          <span>Minecraft</span>
          <span className="text-red-300/80">1.21.4 Fabric</span>
        </div>
      </div>
    </aside>
  );
};
