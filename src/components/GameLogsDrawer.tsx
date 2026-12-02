import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Terminal, X, Copy, Trash2, Power } from 'lucide-react';

export const GameLogsDrawer: React.FC = () => {
  const { showLogsDrawer, setShowLogsDrawer, gameLogs, gameRunning, killGame, addToast } = useLauncherStore();

  if (!showLogsDrawer) return null;

  const copyLogs = () => {
    navigator.clipboard.writeText(gameLogs.join('\n'));
    addToast('success', 'Logs Copied', 'All console output copied to clipboard.');
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 h-64 bg-[#090810]/95 border-t border-purple-500/40 z-40 backdrop-blur-xl flex flex-col shadow-2xl animate-slide-up select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-purple-500/20 bg-[#12101C]/80">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-xs text-white">MINECRAFT GAME CONSOLE & LOGS</span>
          {gameRunning && (
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-mono border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              GAME RUNNING
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {gameRunning && (
            <button
              onClick={killGame}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px] font-bold border border-rose-500/40 transition-colors"
            >
              <Power className="w-3 h-3" />
              <span>Kill Game</span>
            </button>
          )}

          <button
            onClick={copyLogs}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-900/30 hover:bg-purple-900/50 text-purple-300 text-[11px] font-bold border border-purple-500/30 transition-colors"
            title="Copy Logs"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>

          <button
            onClick={() => setShowLogsDrawer(false)}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Log Stream */}
      <div className="flex-1 p-3 overflow-y-auto font-mono text-[11px] text-purple-200/90 space-y-1 bg-[#06050b] select-text">
        {gameLogs.length === 0 ? (
          <div className="text-slate-600 italic py-4 text-center">No game logs available. Launch Minecraft to see console output.</div>
        ) : (
          gameLogs.map((line, idx) => (
            <div key={idx} className="leading-relaxed hover:bg-white/[0.02] px-1 rounded">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
