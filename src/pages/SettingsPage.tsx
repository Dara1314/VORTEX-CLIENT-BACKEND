import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Settings, Cpu, HardDrive, Monitor, CheckCircle, RefreshCw, Folder, Trash2, Terminal, Shield } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { settings, systemInfo, updateSettings, browseJava, browseGameDir, resetLauncherData } = useLauncherStore();

  if (!settings) return null;

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
          <Settings className="w-5 h-5 text-purple-400" />
          LAUNCHER PREFERENCES & SYSTEM CONFIG
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure memory management, Java 21 runtime paths, screen resolutions, and background processes.
        </p>
      </div>

      {/* Section 1: Memory & RAM Allocation */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-pink-400" />
            <h3 className="font-extrabold text-sm text-white">MEMORY & RAM ALLOCATION</h3>
          </div>
          <span className="text-xs font-mono text-purple-300">
            System Total: <strong>{systemInfo?.totalRamGB || 16} GB RAM</strong>
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Allocated Memory to Minecraft:</span>
            <span className="text-pink-400 font-mono font-bold text-sm bg-purple-950/60 border border-purple-500/40 px-3 py-1 rounded-xl">
              {settings.ram} GB RAM
            </span>
          </div>

          <input
            type="range"
            min="2"
            max={settings.maxRam || 16}
            step="1"
            value={settings.ram}
            onChange={(e) => updateSettings({ ram: parseInt(e.target.value, 10) })}
            className="w-full accent-pink-500 cursor-pointer h-2 bg-purple-950 rounded-lg"
          />

          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>2 GB (Minimum)</span>
            <span>4 GB (Recommended for 1.21.4)</span>
            <span>8 GB</span>
            <span>{settings.maxRam || 16} GB (System Max)</span>
          </div>
        </div>
      </section>

      {/* Section 2: Java Runtime Configuration */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-4 h-4 text-emerald-400" />
            <h3 className="font-extrabold text-sm text-white">JAVA 21 RUNTIME EXECUTABLE</h3>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
            Java 21 Compatible
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-slate-300">Active Java Path (javaw.exe / java.exe):</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={settings.javaPath || ''}
              onChange={(e) => updateSettings({ javaPath: e.target.value })}
              className="flex-1 bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs font-mono text-purple-200 focus:outline-none focus:border-pink-500"
            />
            <button
              onClick={browseJava}
              className="px-4 py-2 bg-[#18152b] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs rounded-xl transition-all"
            >
              Browse...
            </button>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">
            Auto-detected: {systemInfo?.javaDetected || 'Standard Java'}
          </span>
        </div>
      </section>

      {/* Section 3: Minecraft Game Directory & JVM Arguments */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
          <div className="flex items-center gap-2.5">
            <Folder className="w-4 h-4 text-pink-400" />
            <h3 className="font-extrabold text-sm text-white">GAME DIRECTORY & JVM ARGUMENTS</h3>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-300">Minecraft Installation Directory:</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.gameDirectory || ''}
                onChange={(e) => updateSettings({ gameDirectory: e.target.value })}
                className="flex-1 bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs font-mono text-purple-200 focus:outline-none focus:border-pink-500"
              />
              <button
                onClick={browseGameDir}
                className="px-4 py-2 bg-[#18152b] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs rounded-xl transition-all"
              >
                Change...
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-300 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-purple-400" />
              <span>Custom JVM Arguments:</span>
            </label>
            <input
              type="text"
              placeholder="-XX:+UseG1GC -XX:+ParallelRefProcEnabled"
              value={settings.jvmArguments || ''}
              onChange={(e) => updateSettings({ jvmArguments: e.target.value })}
              className="w-full bg-[#0B0B10] border border-purple-500/30 rounded-xl px-3 py-2 text-xs font-mono text-purple-200 focus:outline-none focus:border-pink-500"
            />
          </div>
        </div>
      </section>

      {/* Section 4: Game Display & Resolution */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-4 h-4 text-purple-400" />
            <h3 className="font-extrabold text-sm text-white">GAME WINDOW & RESOLUTION</h3>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Standard HD', width: 1280, height: 720 },
            { label: 'Full HD (1080p)', width: 1920, height: 1080 },
            { label: 'Custom Ultra', width: 2560, height: 1440 },
          ].map((res) => {
            const isMatch = settings.resolution?.width === res.width && settings.resolution?.height === res.height;

            return (
              <button
                key={res.label}
                onClick={() => updateSettings({ resolution: { ...settings.resolution, width: res.width, height: res.height } })}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isMatch
                    ? 'bg-purple-950/60 border-purple-500 shadow-glow-purple text-white'
                    : 'bg-[#181528]/60 border-purple-500/15 text-slate-400 hover:text-white'
                }`}
              >
                <span className="font-bold text-xs block">{res.label}</span>
                <span className="text-[10px] font-mono text-purple-300/70">{res.width} × {res.height}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-300">Launch in Fullscreen Mode</span>
          <input
            type="checkbox"
            checked={settings.resolution?.fullscreen || false}
            onChange={(e) => updateSettings({ resolution: { ...settings.resolution, fullscreen: e.target.checked } })}
            className="w-4 h-4 accent-pink-500 cursor-pointer"
          />
        </div>
      </section>

      {/* Section 5: Launcher Behavior & Reset */}
      <section className="bg-[#12101C]/85 border border-purple-500/25 rounded-2xl p-5 backdrop-blur-md shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
          <h3 className="font-extrabold text-sm text-white">LAUNCHER BEHAVIOR & STORAGE</h3>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Close launcher when game launches</span>
            <input
              type="checkbox"
              checked={settings.closeLauncherOnStart || false}
              onChange={(e) => updateSettings({ closeLauncherOnStart: e.target.checked })}
              className="w-4 h-4 accent-pink-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Keep game logs drawer enabled</span>
            <input
              type="checkbox"
              checked={settings.keepLogsOpen || true}
              onChange={(e) => updateSettings({ keepLogsOpen: e.target.checked })}
              className="w-4 h-4 accent-pink-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Automatically check for updates on startup</span>
            <input
              type="checkbox"
              checked={settings.autoCheckUpdates !== false}
              onChange={(e) => updateSettings({ autoCheckUpdates: e.target.checked })}
              className="w-4 h-4 accent-pink-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Start VORTEX CLIENT with Windows</span>
            <input
              type="checkbox"
              checked={settings.startWithWindows || false}
              onChange={(e) => updateSettings({ startWithWindows: e.target.checked })}
              className="w-4 h-4 accent-pink-500 cursor-pointer"
            />
          </div>

          <div className="pt-3 border-t border-purple-500/15 flex items-center justify-between">
            <div>
              <span className="font-bold text-xs text-white block">Reset Launcher Configuration</span>
              <span className="text-[10px] text-slate-500">Restores defaults without deleting downloaded game worlds.</span>
            </div>
            <button
              onClick={resetLauncherData}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold border border-rose-500/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
