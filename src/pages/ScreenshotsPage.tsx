import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { Image, Folder, Copy, Trash2, X, ZoomIn } from 'lucide-react';
import { ScreenshotItem } from '../types/launcher';

export const ScreenshotsPage: React.FC = () => {
  const { screenshots, copyScreenshot, deleteScreenshot, openScreenshotsFolder } = useLauncherStore();
  const [activeLightbox, setActiveLightbox] = useState<ScreenshotItem | null>(null);

  return (
    <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 select-none animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2.5">
            <Image className="w-5 h-5 text-pink-400" />
            SCREENSHOTS GALLERY
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse high-resolution in-game screenshots taken with F2. Copy to clipboard or open in Explorer.
          </p>
        </div>

        <button
          onClick={openScreenshotsFolder}
          className="flex items-center gap-2 bg-[#18152b] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
        >
          <Folder className="w-4 h-4" />
          <span>Open Folder</span>
        </button>
      </div>

      {/* Gallery Grid */}
      {screenshots.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-[#12101C]/60 border border-purple-500/20 rounded-3xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-3">
            <Image className="w-8 h-8" />
          </div>
          <h3 className="font-extrabold text-sm text-white">No Screenshots Yet</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Press <kbd className="px-2 py-0.5 bg-black/40 border border-purple-500/40 rounded font-mono text-pink-400">F2</kbd> inside Minecraft to capture in-game moments.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {screenshots.map((sc) => (
            <div
              key={sc.filename}
              className="group relative rounded-2xl overflow-hidden border border-purple-500/25 bg-[#141220] shadow-lg flex flex-col justify-between"
            >
              <div
                onClick={() => setActiveLightbox(sc)}
                className="relative aspect-video bg-black/40 overflow-hidden cursor-pointer"
              >
                <img
                  src={sc.dataUrl}
                  alt={sc.filename}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <ZoomIn className="w-6 h-6 text-pink-400" />
                </div>
              </div>

              <div className="p-3 flex items-center justify-between text-xs bg-[#100e1a]">
                <div className="flex flex-col">
                  <span className="font-bold text-white truncate max-w-[130px]">{sc.filename}</span>
                  <span className="text-[10px] text-purple-300/70 font-mono">{sc.date} • {sc.sizeMb} MB</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => copyScreenshot(sc.path)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                    title="Copy to Clipboard"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteScreenshot(sc.path)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Delete Screenshot"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setActiveLightbox(null)}>
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={activeLightbox.dataUrl}
              alt={activeLightbox.filename}
              className="max-w-full max-h-[80vh] rounded-2xl border border-purple-500/40 shadow-2xl object-contain"
            />
            <div className="mt-3 flex items-center gap-4 text-xs font-mono text-purple-300">
              <span>{activeLightbox.filename}</span>
              <button
                onClick={() => copyScreenshot(activeLightbox.path)}
                className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold flex items-center gap-1.5"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Image</span>
              </button>
              <button
                onClick={() => setActiveLightbox(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
