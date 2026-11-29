import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import { X, QrCode, CheckCircle, ShieldCheck, Sparkles, Loader2, ArrowRight } from 'lucide-react';

export const TopUpModal: React.FC = () => {
  const { activeTopUpModal, setActiveTopUpModal, confirmTopUp } = useLauncherStore();
  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!activeTopUpModal) return;
    setLoading(true);
    const api = getAPI();
    api.store.createPaymentOrder(activeTopUpModal).then((res: any) => {
      setOrderData(res);
      setLoading(false);
    });
  }, [activeTopUpModal]);

  if (!activeTopUpModal) return null;

  const handleSimulatePayment = async () => {
    setIsProcessing(true);
    setTimeout(async () => {
      await confirmTopUp(orderData?.orderId || 'ORD-SIMULATED', activeTopUpModal);
      setIsProcessing(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="relative w-full max-w-lg bg-[#12101C] border border-purple-500/40 rounded-2xl shadow-[0_0_50px_rgba(168,85,247,0.35)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-purple-500/20 bg-gradient-to-r from-purple-950/60 to-[#12101C]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-glow-purple">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white tracking-wide">V-COIN SECURE CHECKOUT</h3>
              <p className="text-[11px] text-purple-300/70 font-mono">Order: {orderData?.orderId || 'Generating...'}</p>
            </div>
          </div>
          <button
            onClick={() => setActiveTopUpModal(null)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Item details */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-purple-950/30 border border-purple-500/30">
            <div>
              <span className="text-xs text-purple-300 font-bold block">{activeTopUpModal.name}</span>
              <span className="text-xs text-slate-400">
                +{activeTopUpModal.coins?.toLocaleString()} V-Coins
                {activeTopUpModal.bonus ? ` (+${activeTopUpModal.bonus} Bonus)` : ''}
              </span>
            </div>
            <div className="text-right">
              <span className="text-lg font-extrabold text-emerald-400 font-mono">{activeTopUpModal.price}</span>
              <span className="text-[10px] text-slate-400 block">Instant Delivery</span>
            </div>
          </div>

          {/* QR Code Section */}
          <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-[#090810] border border-purple-500/20">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-8 text-purple-300">
                <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
                <span className="text-xs font-mono">Generating secure KHQR code...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="p-2.5 bg-white rounded-xl shadow-lg border-2 border-purple-500/50">
                  <img
                    src={orderData?.qrUrl || 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=VORTEX_DEMO'}
                    alt="KHQR / ABA / Bakong QR"
                    className="w-44 h-44 object-contain"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
                  <QrCode className="w-3.5 h-3.5 text-pink-400" />
                  <span>Scan with Bakong, ABA Bank, or KHQR App</span>
                </div>
              </div>
            )}
          </div>

          {/* Security & Guarantee */}
          <div className="flex items-center gap-2 text-[11px] text-purple-300/80 bg-purple-900/20 p-2.5 rounded-lg border border-purple-500/20">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>256-bit Encrypted Transaction. V-Coins credit immediately upon confirmation.</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#090810]/80 border-t border-purple-500/20 flex items-center justify-between gap-3">
          <button
            onClick={() => setActiveTopUpModal(null)}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSimulatePayment}
            disabled={isProcessing}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-glow-green transition-all disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                <span>Confirming Order...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-black" />
                <span>Confirm / Complete Payment</span>
                <ArrowRight className="w-3.5 h-3.5 text-black" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
