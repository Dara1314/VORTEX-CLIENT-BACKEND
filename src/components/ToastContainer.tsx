import React from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useLauncherStore();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border backdrop-blur-xl shadow-2xl transition-all duration-300 animate-slide-in ${
              isSuccess
                ? 'bg-[#0f1715]/95 border-emerald-500/50 text-emerald-100 shadow-glow-green'
                : isError
                ? 'bg-[#1a0f12]/95 border-rose-500/50 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                : 'bg-[#12101e]/95 border-purple-500/50 text-purple-100 shadow-glow-purple'
            }`}
          >
            {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {isError && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
            {!isSuccess && !isError && <Info className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />}

            <div className="flex flex-col flex-1 text-xs">
              <span className="font-bold text-white tracking-wide">{toast.title}</span>
              <span className="text-slate-300 mt-0.5 leading-relaxed">{toast.message}</span>
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white p-0.5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
