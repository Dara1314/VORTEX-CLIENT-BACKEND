import React, { useState, useEffect, useMemo } from 'react';
import { renderSVG } from 'uqr';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import {
  X,
  QrCode,
  ShieldCheck,
  Loader2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ArrowRight,
  Coins,
  Clock,
  AlertCircle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

interface CoinPackage {
  id: string;
  name: string;
  coinAmount: number;
  bonusCoins?: number;
  price: number;
  currency: string;
  badge?: string;
  popular?: boolean;
}

const TERMINAL_STATUSES = new Set(['paid', 'completed', 'expired', 'failed', 'cancelled']);

const RielMedallion: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`w-10 h-10 rounded-full bg-red-600 border-2 border-white shadow-md flex items-center justify-center text-white font-black text-base ${className}`}
  >
    $
  </div>
);

export const TopUpModal: React.FC = () => {
  const { activeTopUpModal, setActiveTopUpModal, vCoins, loadWallet, addToast, setActiveTab } = useLauncherStore();
  const api = getAPI();

  const [step, setStep] = useState<'select' | 'confirm' | 'pay' | 'success'>('select');
  const [packages, setPackages] = useState<CoinPackage[]>([]);
  const [selectedPack, setSelectedPack] = useState<CoinPackage | null>(null);
  const [packagesLoading, setPackagesLoading] = useState(true);

  // Payment & CutLuy Polling State
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);
  const [paymentStatus, setPaymentStatus] = useState<string>('pending');
  const [isCheckingNow, setIsCheckingNow] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5 mins (matches CutLuy expiry)
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Load coin packages & reconcile any recently paid CutLuy orders when modal opens
  useEffect(() => {
    if (!activeTopUpModal) {
      setStep('select');
      setSelectedPack(null);
      setOrderData(null);
      setPaymentStatus('pending');
      setPaymentError(null);
      setShowCancelPrompt(false);
      return;
    }

    api.store.reconcilePayments?.().then((res: any) => {
      if (res?.reconciled > 0) loadWallet();
    }).catch(() => {});

    setPackagesLoading(true);
    api.store.getCoinPackages().then((res: any) => {
      const list = res?.packages || [];
      const mapped: CoinPackage[] = list.map((p: any) => ({
        id: p.id,
        name: p.name,
        coinAmount: p.coinAmount || p.coin_amount || 1000,
        bonusCoins: p.bonusCoins || (p.badge?.includes('BONUS') ? Math.round((p.coinAmount || p.coin_amount) * 0.15) : 0),
        price: Number(p.price) || 1.5,
        currency: p.currency || 'USD',
        badge: p.badge,
        popular: p.popular,
      }));
      setPackages(mapped);
      setPackagesLoading(false);

      if (activeTopUpModal.id || activeTopUpModal.coins) {
        const found = mapped.find((m) => m.id === activeTopUpModal.id) || {
          id: activeTopUpModal.id || `coin_${activeTopUpModal.coins || 2500}`,
          name: activeTopUpModal.name || `${activeTopUpModal.coins?.toLocaleString()} V-Coins`,
          coinAmount: activeTopUpModal.coins || 2500,
          bonusCoins: activeTopUpModal.bonus || 0,
          price:
            typeof activeTopUpModal.price === 'number'
              ? activeTopUpModal.price
              : parseFloat(String(activeTopUpModal.price).replace(/[^0-9.]/g, '')) || 3.5,
          currency: 'USD',
        };
        setSelectedPack(found);
        startCheckout(found);
      } else {
        setStep('select');
        if (mapped.length > 0) {
          setSelectedPack(mapped.find((p) => p.popular) || mapped[1] || mapped[0]);
        }
      }
    }).catch(() => {
      setPackagesLoading(false);
    });
  }, [activeTopUpModal]);

  // Countdown timer synced to order expiresAt
  useEffect(() => {
    if (step !== 'pay' || !orderData || TERMINAL_STATUSES.has(paymentStatus)) return;
    const interval = setInterval(() => {
      if (orderData?.expiresAt) {
        const diff = Math.max(0, Math.floor((new Date(orderData.expiresAt).getTime() - Date.now()) / 1000));
        setCountdown(diff);
        if (diff === 0) setPaymentStatus('expired');
      } else {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [step, orderData, paymentStatus]);

  // Live CutLuy Polling every 3000ms (stops automatically on terminal state)
  useEffect(() => {
    if (step !== 'pay' || !orderData?.orderId || TERMINAL_STATUSES.has(paymentStatus)) return;

    const interval = setInterval(async () => {
      try {
        const res = await api.store.checkPaymentStatus(orderData.orderId);
        const nextStatus = res?.status;
        if (nextStatus && nextStatus !== paymentStatus) {
          setPaymentStatus(nextStatus);
        }
        if (nextStatus === 'paid' || nextStatus === 'completed') {
          await handlePaymentCompleted(res?.coin_amount);
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [step, orderData, paymentStatus]);

  const qrSvg = useMemo(() => {
    if (orderData?.qrSvg) return orderData.qrSvg;
    if (!orderData?.qrString) return '';
    try {
      return renderSVG(orderData.qrString, { ecc: 'H' });
    } catch {
      return '';
    }
  }, [orderData]);

  const startCheckout = async (pkg: CoinPackage, forceNew = false) => {
    setOrderLoading(true);
    setPaymentError(null);
    setPaymentStatus('pending');
    setStep('pay');
    setCountdown(300);

    try {
      const res: any = await api.store.createPaymentOrder({
        id: pkg.id,
        name: pkg.name,
        coins: pkg.coinAmount,
        bonus: pkg.bonusCoins || 0,
        price: `$${pkg.price.toFixed(2)}`,
        forceNew,
      });
      if (!res?.success) {
        throw new Error(res?.error || 'CutLuy payment creation failed');
      }
      setOrderData(res);
      setPaymentStatus(res.status || 'pending');
      if (res.expiresAt) {
        const diff = Math.max(10, Math.floor((new Date(res.expiresAt).getTime() - Date.now()) / 1000));
        setCountdown(diff);
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to initialize CutLuy KHQR payment.';
      setPaymentError(msg);
      addToast('error', 'Checkout Error', msg);
    } finally {
      setOrderLoading(false);
    }
  };

  const handlePaymentCompleted = async (creditedCoins?: number) => {
    if (step === 'success') return;
    setPaymentStatus('paid');
    setStep('success');
    await loadWallet();
    const totalAdded = creditedCoins || (selectedPack?.coinAmount || 0) + (selectedPack?.bonusCoins || 0);
    addToast('success', 'Payment Received!', `+${totalAdded.toLocaleString()} V-Coins credited to your balance!`);
  };

  const handleManualVerify = async () => {
    if (!orderData?.orderId || isCheckingNow) return;
    setIsCheckingNow(true);
    try {
      const res = await api.store.confirmPayment?.({ orderId: orderData.orderId });
      if (res?.success && res?.status === 'paid') {
        await handlePaymentCompleted(res.added);
      } else {
        const nextStatus = res?.status || 'pending';
        setPaymentStatus(nextStatus);
        if (nextStatus === 'scanned') {
          addToast('info', 'QR Scanned', 'Confirm the payment in your banking app.');
        } else if (nextStatus === 'expired' || nextStatus === 'failed') {
          addToast('error', 'Payment Expired', 'Please generate a fresh KHQR code.');
        } else {
          addToast('info', 'Waiting for Payment', 'No bank confirmation received yet. Scan the KHQR or open CutLuy checkout.');
        }
      }
    } finally {
      setIsCheckingNow(false);
    }
  };

  const handleClose = async () => {
    if (step === 'pay' && !TERMINAL_STATUSES.has(paymentStatus) && orderData && !showCancelPrompt) {
      setShowCancelPrompt(true);
      return;
    }
    setActiveTopUpModal(null);
  };

  if (!activeTopUpModal) return null;

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const timeStr = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  const isDone = paymentStatus === 'paid' || paymentStatus === 'completed';
  const isScanned = paymentStatus === 'scanned';
  const isExpired = paymentStatus === 'expired' || paymentStatus === 'failed' || paymentStatus === 'cancelled';
  const showQr = !isDone && !isScanned && !isExpired && !orderLoading && !paymentError && !!qrSvg;

  return (
    <div className="fixed inset-0 z-50 bg-transparent flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="relative w-full max-w-4xl bg-transparent backdrop-blur-md border border-purple-500/40 rounded-2xl shadow-[0_0_60px_rgba(168,85,247,0.4)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-purple-500/20 bg-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-glow-purple">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-white tracking-wider uppercase">
                {step === 'select' && 'TOP UP VORTEX COINS'}
                {step === 'confirm' && 'CONFIRM TOP UP'}
                {step === 'pay' && 'CUTLUY KHQR AUTO-PAYMENT'}
                {step === 'success' && 'PAYMENT RECEIVED'}
              </h3>
              <p className="text-[11px] text-purple-300/80 font-mono">
                Live Bakong KHQR • Auto V-Coins Fulfillment
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance Status Banner */}
        <div className="px-6 py-2.5 bg-[#0B0A14] border-b border-purple-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">YOUR BALANCE:</span>
            <span className="text-sm font-black text-white font-mono">{vCoins.toLocaleString()}</span>
            <span className="text-xs text-pink-400 font-extrabold">V-COINS</span>
          </div>
          <button
            onClick={() => {
              setActiveTopUpModal(null);
              setActiveTab('store');
            }}
            className="text-[11px] font-bold text-purple-400 hover:text-pink-300 transition-colors underline"
          >
            Open Store / Inventory →
          </button>
        </div>

        {/* STEP 1: SELECT PACKAGE */}
        {step === 'select' && (
          <div className="p-6 flex flex-col gap-4 overflow-y-auto">
            <div className="text-xs text-purple-200/80">
              Select a V-Coins pack. Once you scan and confirm with any Bakong/KHQR banking app, coins credit automatically within seconds.
            </div>

            {packagesLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-purple-300 gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-pink-500" />
                <span className="text-xs font-mono">Loading packages...</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-3">
                {packages.map((pkg) => {
                  const isSelected = selectedPack?.id === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPack(pkg)}
                      className={`relative p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between group ${
                        isSelected
                          ? 'bg-purple-950/80 border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.35)] scale-[1.02]'
                          : 'bg-[#151222] border-purple-500/30 hover:border-purple-400/70'
                      }`}
                    >
                      {pkg.badge && (
                        <div className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-[9px] font-black text-white uppercase shadow-sm">
                          {pkg.badge}
                        </div>
                      )}

                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-purple-300 tracking-wide">{pkg.name}</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-black text-white font-mono">{pkg.coinAmount.toLocaleString()}</span>
                          <span className="text-[10px] text-pink-400 font-bold">COINS</span>
                        </div>
                        {pkg.bonusCoins ? (
                          <span className="text-[10px] font-bold text-emerald-400 font-mono">
                            +{pkg.bonusCoins.toLocaleString()} BONUS
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 pt-2 border-t border-purple-500/20 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-400 font-mono">
                          ${pkg.price.toFixed(2)}
                        </span>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                            isSelected ? 'bg-pink-500 text-white font-black' : 'border border-purple-500/40 text-transparent'
                          }`}
                        >
                          ✓
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 flex items-center justify-between border-t border-purple-500/20 mt-2">
              <span className="text-xs text-slate-400">
                {selectedPack ? (
                  <>
                    Selected: <span className="font-bold text-white font-mono">{selectedPack.name}</span> (${selectedPack.price.toFixed(2)})
                  </>
                ) : (
                  'Select a coin package to continue'
                )}
              </span>
              <button
                disabled={!selectedPack}
                onClick={() => setStep('confirm')}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-glow-purple disabled:opacity-40 transition-all"
              >
                <span>CONTINUE</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CONFIRMATION */}
        {step === 'confirm' && selectedPack && (
          <div className="p-6 flex flex-col gap-4">
            <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                <span className="text-xs text-slate-400">Package Selected</span>
                <span className="text-xs font-bold text-white font-mono">{selectedPack.name}</span>
              </div>
              <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                <span className="text-xs text-slate-400">Base Coins</span>
                <span className="text-xs font-bold text-purple-300 font-mono">{selectedPack.coinAmount.toLocaleString()} V-Coins</span>
              </div>
              {selectedPack.bonusCoins ? (
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                  <span className="text-xs text-emerald-400">Bonus Coins Included</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">+{selectedPack.bonusCoins.toLocaleString()} V-Coins</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider">TOTAL TO RECEIVE</span>
                <span className="text-base font-black text-pink-400 font-mono">
                  {(selectedPack.coinAmount + (selectedPack.bonusCoins || 0)).toLocaleString()} V-COINS
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-purple-500/30">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider">PRICE DUE</span>
                <span className="text-lg font-black text-emerald-400 font-mono">${selectedPack.price.toFixed(2)} USD</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-purple-300/80 bg-purple-900/20 p-2.5 rounded-lg border border-purple-500/20">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Powered by live CutLuy KHQR API. Real-time bank detection credits your V-Coins automatically.</span>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-purple-500/20">
              <button
                onClick={() => setStep('select')}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>BACK</span>
              </button>
              <button
                onClick={() => startCheckout(selectedPack)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 hover:from-emerald-400 hover:to-green-400 text-black font-extrabold text-xs shadow-glow-green transition-all"
              >
                <span>GENERATE LIVE KHQR</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CUTLUY KHQR PAYMENT CARD */}
        {step === 'pay' && (
          <div className="p-5 flex flex-col gap-3 overflow-y-auto">
            {showCancelPrompt ? (
              <div className="p-5 rounded-xl bg-red-950/40 border border-red-500/40 flex flex-col items-center text-center gap-3">
                <AlertCircle className="w-8 h-8 text-red-400" />
                <h4 className="font-extrabold text-sm text-white">CANCEL PAYMENT?</h4>
                <p className="text-xs text-slate-300">
                  Order <span className="font-mono text-white">{orderData?.orderId}</span> is waiting for bank confirmation.
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <button
                    onClick={() => setShowCancelPrompt(false)}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
                  >
                    KEEP WAITING
                  </button>
                  <button
                    onClick={async () => {
                      if (orderData?.orderId) {
                        await api.store.cancelPaymentOrder?.(orderData.orderId);
                      }
                      setShowCancelPrompt(false);
                      setActiveTopUpModal(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white transition-colors"
                  >
                    CANCEL ORDER
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Top Status & Countdown */}
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs">
                  <div>
                    <span className="font-bold text-white block">{selectedPack?.name}</span>
                    <span className="text-[11px] text-emerald-400 font-mono">
                      +{((orderData?.coinAmount || selectedPack?.coinAmount || 0) + (selectedPack?.bonusCoins || 0)).toLocaleString()} V-COINS
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5 text-[10px] text-emerald-400 font-mono">
                      <span className="relative flex h-2 w-2">
                        {!TERMINAL_STATUSES.has(paymentStatus) && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        )}
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      <span>{TERMINAL_STATUSES.has(paymentStatus) ? paymentStatus.toUpperCase() : 'AUTO-LISTENER LIVE'}</span>
                    </div>
                    <span className="text-[10px] text-purple-300/80 flex items-center justify-end gap-1 mt-0.5 font-mono">
                      <Clock className="w-3 h-3 text-pink-400" />
                      {timeStr}
                    </span>
                  </div>
                </div>

                {/* Official CutLuy KHQR PaymentCard */}
                <div className="mx-auto w-full max-w-[290px]">
                  <div className="overflow-hidden rounded-2xl bg-white shadow-xl text-slate-800">
                    {/* 1. Red KHQR Header */}
                    <div className="flex items-center justify-center bg-red-500 px-4 py-2.5">
                      <span className="text-white font-black tracking-[0.22em] text-sm">KHQR</span>
                    </div>

                    {/* 2. Merchant + Amount + Dashed Tear Line + Folded Corner */}
                    <div className="relative border-b border-dashed border-gray-300 px-5 py-3">
                      <div className="absolute -top-px right-0 h-0 w-0 border-t-[20px] border-l-[20px] border-t-red-500 border-l-transparent" />
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-600">VORTEX CLIENT</h3>
                        <span className="text-[10px] font-mono text-slate-400">{orderData?.orderId}</span>
                      </div>
                      <div className="flex items-end gap-1.5 mt-0.5">
                        <h2 className="text-2xl font-black text-gray-800 leading-none">
                          {orderData?.amount || selectedPack?.price.toFixed(2)}
                        </h2>
                        <span className="text-xs font-bold text-slate-500">{orderData?.currency || 'USD'}</span>
                      </div>
                    </div>

                    {/* 3. Square QR OR Terminal State Panel */}
                    <div className="relative flex items-center justify-center min-h-[240px] p-4 bg-white">
                      {orderLoading ? (
                        <div className="flex flex-col items-center gap-2 text-slate-500">
                          <Loader2 className="w-8 h-8 animate-spin text-red-500" />
                          <span className="text-xs font-mono">Creating CutLuy KHQR...</span>
                        </div>
                      ) : paymentError ? (
                        <div className="flex flex-col items-center text-center gap-2 p-3">
                          <AlertCircle className="w-8 h-8 text-red-500" />
                          <p className="text-xs font-bold text-slate-700">{paymentError}</p>
                          <button
                            onClick={() => selectedPack && startCheckout(selectedPack, true)}
                            className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-bold"
                          >
                            Retry
                          </button>
                        </div>
                      ) : isDone ? (
                        <div className="flex flex-col items-center text-center gap-2 p-4">
                          <CheckCircle2 className="w-12 h-12 text-green-600" />
                          <h4 className="text-sm font-black text-slate-800">Payment received</h4>
                          <p className="text-xs text-slate-500">Coins credited! You can close this page.</p>
                        </div>
                      ) : isExpired ? (
                        <div className="flex flex-col items-center text-center gap-2 p-4">
                          <Clock className="w-12 h-12 text-orange-500" />
                          <h4 className="text-sm font-black text-slate-800">Payment expired</h4>
                          <p className="text-xs text-slate-500">This QR code is no longer valid.</p>
                          <button
                            onClick={() => selectedPack && startCheckout(selectedPack, true)}
                            className="mt-1 px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-colors"
                          >
                            Generate New KHQR
                          </button>
                        </div>
                      ) : isScanned ? (
                        <div className="flex flex-col items-center text-center gap-2 p-4">
                          <CheckCircle2 className="w-12 h-12 text-green-600 animate-pulse" />
                          <h4 className="text-sm font-black text-slate-800">QR scanned</h4>
                          <p className="text-xs text-slate-500">Confirm the payment in your banking app.</p>
                        </div>
                      ) : (
                        <div className="aspect-square w-full relative flex items-center justify-center">
                          <div
                            className="w-full h-full [&_svg]:h-full [&_svg]:w-full"
                            dangerouslySetInnerHTML={{ __html: qrSvg }}
                          />
                          {showQr && (
                            <RielMedallion className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-pink-400" />
                    <span>Scan with ABA, Bakong, Wing, ACLEDA, or any KHQR app</span>
                  </p>
                </div>

                {/* Footer Action Controls */}
                <div className="pt-2 border-t border-purple-500/20 flex items-center justify-between gap-2">
                  <button
                    onClick={handleClose}
                    className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>

                  <div className="flex items-center gap-2">
                    {orderData?.checkoutUrl && !isExpired && !isDone && (
                      <button
                        onClick={() => api.store.openCheckoutUrl?.(orderData.checkoutUrl)}
                        className="flex items-center gap-1.5 bg-purple-600/25 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-xs font-bold px-3 py-2 rounded-xl transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Checkout</span>
                      </button>
                    )}

                    <button
                      onClick={handleManualVerify}
                      disabled={isCheckingNow || isDone}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 hover:from-emerald-400 hover:to-green-400 text-black font-extrabold text-xs px-4 py-2 rounded-xl shadow-glow-green transition-all disabled:opacity-50"
                    >
                      {isCheckingNow ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                          <span>Checking...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 text-black" />
                          <span>Check Status</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 4: SUCCESS SCREEN */}
        {step === 'success' && (
          <div className="p-8 flex flex-col items-center justify-center text-center gap-4 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shadow-glow-green text-emerald-400 animate-bounce">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div>
              <h3 className="text-xl font-black text-white tracking-wide">✓ TOP UP SUCCESSFUL!</h3>
              <p className="text-xs text-purple-200/80 mt-1">
                Verified by CutLuy KHQR — your VORTEX balance has been updated.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/30 w-full max-w-sm flex flex-col gap-1.5">
              <span className="text-xs text-slate-400">CREDITED AMOUNT</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">
                +{((orderData?.coinAmount || selectedPack?.coinAmount || 0) + (selectedPack?.bonusCoins || 0)).toLocaleString()} V-COINS
              </span>
              <span className="text-xs text-purple-300 font-mono mt-1">
                New Balance: <span className="font-bold text-white font-mono">{vCoins.toLocaleString()} V-Coins</span>
              </span>
            </div>

            <div className="flex items-center gap-3 w-full max-w-sm mt-2">
              <button
                onClick={() => {
                  setActiveTopUpModal(null);
                  setActiveTab('store');
                }}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-glow-purple transition-all"
              >
                OPEN STORE
              </button>
              <button
                onClick={() => setActiveTopUpModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs transition-colors"
              >
                BACK TO MENU
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
