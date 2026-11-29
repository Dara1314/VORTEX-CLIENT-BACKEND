import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { X, Sparkles, CheckCircle, Zap } from 'lucide-react';

export const PatchNotesModal: React.FC = () => {
  const { patchNotesModalOpen, setPatchNotesModalOpen } = useLauncherStore();

  if (!patchNotesModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="w-full max-w-lg bg-[#12101C] border border-purple-500/40 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-purple-500/20 bg-gradient-to-r from-purple-950/60 to-[#12101C]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white">VORTEX CLIENT 1.21.4 — WINTER RELEASE</h3>
              <span className="text-[10px] text-purple-300/70 font-mono">Build 2026.11.29 • Production Ready</span>
            </div>
          </div>
          <button
            onClick={() => setPatchNotesModalOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notes */}
        <div className="p-5 flex flex-col gap-4 max-h-96 overflow-y-auto text-xs">
          <div className="flex flex-col gap-2">
            <span className="font-bold text-white flex items-center gap-1.5 text-sm">
              <Zap className="w-4 h-4 text-emerald-400" />
              What's New in This Update
            </span>
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Multiplayer Cape Synchronization:</strong> All equipped capes (Vortex Cape, Galaxy Cape, Neon Wings, and custom PNG uploads) now sync seamlessly into singleplayer and all multiplayer servers via local injection.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Zero Black-Screen Architecture:</strong> Native Electron asset resolution with `HashRouter` and offline-first fallback guarantees instantaneous launcher loading.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>3D Interactive Skin & Cape Studio:</strong> Real-time 3D character viewer powered by `skinview3d` with front/back inspection, walking, and idle animations.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Integrated Mod Manager:</strong> Real-time `.jar` and `.jar.disabled` toggle switches directly updating your Minecraft installation.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Live Server Ping & Player Counts:</strong> Direct protocol status ping for Hypixel, Vortex Network, Minemen, and custom servers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-purple-950/20 border-t border-purple-500/20 flex justify-end">
          <button
            onClick={() => setPatchNotesModalOpen(false)}
            className="px-5 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs rounded-xl shadow-glow-purple"
          >
            Got it, Let's Play!
          </button>
        </div>
      </div>
    </div>
  );
};
