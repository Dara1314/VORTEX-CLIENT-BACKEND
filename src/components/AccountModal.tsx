import React, { useState, useEffect } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { getAPI } from '../services/api';
import {
  X,
  Check,
  Trash2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Copy,
  AlertTriangle,
  Play,
  KeyRound,
  CheckCircle2,
  Lock,
  UserX,
} from 'lucide-react';

export const AccountModal: React.FC = () => {
  const {
    accountModalOpen,
    setAccountModalOpen,
    accounts,
    selectedAccount,
    selectAccount,
    addOfflineAccount,
    removeAccount,
    loadAccounts,
    launchGame,
    addToast,
  } = useLauncherStore();

  const api = getAPI();

  // Tabs: 'premium' | 'offline'
  const [activeTab, setActiveTab] = useState<'premium' | 'offline'>('premium');

  // Offline form state
  const [offlineName, setOfflineName] = useState('');
  const [isSubmittingOffline, setIsSubmittingOffline] = useState(false);

  // Microsoft OAuth Flow state
  const [authStage, setAuthStage] = useState<'idle' | 'authorizing' | 'verifying' | 'success' | 'error' | 'not_owned'>('idle');
  const [deviceInfo, setDeviceInfo] = useState<{
    user_code: string;
    device_code: string;
    verification_uri: string;
    expires_in: number;
    interval: number;
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifiedAccount, setVerifiedAccount] = useState<any | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!accountModalOpen) {
      setAuthStage('idle');
      setDeviceInfo(null);
      setAuthError(null);
      setCopiedCode(false);
    }
  }, [accountModalOpen]);

  if (!accountModalOpen) return null;

  // --- START MICROSOFT OAUTH FLOW (INTERACTIVE POPUP OR DEVICE CODE) ---
  const handleStartMicrosoftAuth = async () => {
    setAuthStage('authorizing');
    setDeviceInfo(null);
    setAuthError(null);
    try {
      const data = await api.mcAuth.startMicrosoftAuth();

      // Official Interactive Electron BrowserWindow OAuth result
      if (data?.mode === 'interactive') {
        if (data.success && data.account) {
          setAuthStage('success');
          setVerifiedAccount(data.account);
          await loadAccounts();
          addToast('success', 'Premium Verified', `Welcome ${data.account.username}! Minecraft Java ownership confirmed.`);
          return;
        }
        if (data.cancelled) {
          setAuthStage('idle');
          return;
        }
        const errMsg = data.error || 'Microsoft authentication failed.';
        if (errMsg.includes('MINECRAFT_NOT_OWNED') || errMsg.includes('NO_PROFILE') || errMsg.includes('does not have')) {
          setAuthStage('not_owned');
          setAuthError('This Microsoft account does not have verified Minecraft Java ownership.');
        } else {
          setAuthStage('error');
          setAuthError(errMsg);
        }
        return;
      }

      if (!data || !data.device_code) {
        throw new Error(data?.message || data?.error || 'Failed to initiate Microsoft login');
      }

      setDeviceInfo(data);

      // Start automatic token polling in the background (for custom Azure Client ID device flow)
      pollForToken(data.device_code, data.interval || 5);
    } catch (err: any) {
      const msg = err.message || 'Microsoft login initialization failed';
      if (msg.includes('MINECRAFT_NOT_OWNED') || msg.includes('NO_PROFILE')) {
        setAuthStage('not_owned');
        setAuthError('This Microsoft account does not have verified Minecraft Java ownership.');
      } else {
        setAuthStage('error');
        setAuthError(msg);
      }
    }
  };

  // --- POLL MICROSOFT TOKEN ---
  const pollForToken = async (deviceCode: string, intervalSeconds: number) => {
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes max

    const intervalId = setInterval(async () => {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(intervalId);
        setAuthStage('error');
        setAuthError('Authentication timed out. Please try again.');
        return;
      }

      try {
        const res = await api.mcAuth.pollMicrosoftToken(deviceCode);
        if (res.success && res.account) {
          clearInterval(intervalId);
          setAuthStage('success');
          setVerifiedAccount(res.account);
          await loadAccounts();
          addToast('success', 'Premium Verified', `Welcome ${res.account.username}! Minecraft Java ownership confirmed.`);
        } else if (res.pending) {
          // Still waiting for user to enter code in browser
        } else if (res.error) {
          clearInterval(intervalId);
          if (res.error.includes('MINECRAFT_NOT_OWNED') || res.error.includes('does not have')) {
            setAuthStage('not_owned');
            setAuthError('This Microsoft account does not have verified Minecraft Java ownership.');
          } else {
            setAuthStage('error');
            setAuthError(res.error);
          }
        }
      } catch (err: any) {
        // Continue polling unless error is terminal
      }
    }, Math.max(intervalSeconds, 4) * 1000);
  };

  const copyUserCode = () => {
    if (deviceInfo?.user_code) {
      navigator.clipboard.writeText(deviceInfo.user_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  // --- SUBMIT OFFLINE ACCOUNT ---
  const handleAddOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offlineName.trim()) return;
    setIsSubmittingOffline(true);
    try {
      await addOfflineAccount(offlineName.trim());
      setOfflineName('');
    } finally {
      setIsSubmittingOffline(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="w-full max-w-xl bg-[#12101C] border border-purple-500/40 rounded-3xl shadow-[0_0_40px_rgba(168,85,247,0.35)] overflow-hidden flex flex-col">
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-purple-500/20 bg-gradient-to-r from-purple-950/60 via-[#181128] to-[#12101C]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-400/50 flex items-center justify-center text-pink-400 shadow-[0_0_12px_rgba(236,72,153,0.5)]">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-wide text-white uppercase">MINECRAFT ACCOUNTS MANAGER</h3>
              <p className="text-[11px] text-purple-300/70 font-mono">Official Microsoft Premium & Offline Authentication</p>
            </div>
          </div>
          <button
            onClick={() => setAccountModalOpen(false)}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 flex flex-col gap-5 overflow-y-auto max-h-[80vh]">
          {/* SECTION 1: SAVED ACCOUNTS CAROUSEL / LIST */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="font-mono uppercase tracking-wider text-purple-300/80">Saved Accounts ({accounts.length})</span>
              <span className="text-[11px] text-slate-500 font-normal">Click to equip account for game launch</span>
            </div>

            <div className="flex flex-col gap-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
              {accounts.map((acc) => {
                const isSelected = selectedAccount?.id === acc.id;
                const isPremium = (acc.type === 'microsoft' || (acc as any).accountType === 'microsoft') && acc.ownershipVerified;

                return (
                  <div
                    key={acc.id}
                    onClick={() => selectAccount(acc.id)}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-950/80 to-[#1e1433] border-purple-400 shadow-[0_0_18px_rgba(168,85,247,0.35)]'
                        : 'bg-[#181528]/70 border-purple-500/15 hover:border-purple-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-purple-400/40 bg-black/50 flex-shrink-0">
                        <img
                          src={acc.avatarUrl || `https://mc-heads.net/avatar/${acc.username}/128`}
                          alt={acc.username}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://mc-heads.net/avatar/MHF_Steve';
                          }}
                        />
                      </div>

                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs text-white truncate">{acc.username}</span>
                          {isPremium ? (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full font-mono bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-yellow-300 border border-yellow-500/40 flex items-center gap-1 shadow-sm">
                              <ShieldCheck className="w-2.5 h-2.5 text-yellow-400" />
                              PREMIUM VERIFIED
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono bg-slate-800 text-slate-400 border border-slate-700">
                              OFFLINE
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono border border-emerald-500/40 font-black">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-purple-300/60 font-mono truncate">
                          UUID: {acc.uuid}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {isSelected ? (
                        <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-300">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      ) : null}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeAccount(acc.id);
                        }}
                        className="text-slate-500 hover:text-rose-400 p-2 rounded-lg hover:bg-white/5 transition-colors"
                        title="Remove Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: DUAL TAB SWITCHER (Add Premium vs Add Offline) */}
          <div className="flex flex-col gap-4 border-t border-purple-500/20 pt-4">
            <div className="grid grid-cols-2 p-1 bg-[#0d0b16] rounded-2xl border border-purple-500/25">
              <button
                onClick={() => {
                  setActiveTab('premium');
                  setAuthStage('idle');
                  setAuthError(null);
                }}
                className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'premium'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-[0_0_15px_rgba(236,72,153,0.4)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Add Premium Account
              </button>

              <button
                onClick={() => {
                  setActiveTab('offline');
                  setAuthStage('idle');
                }}
                className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'offline'
                    ? 'bg-[#1e1933] text-white border border-purple-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                Add Offline Account
              </button>
            </div>

            {/* TAB CONTENT: ADD PREMIUM ACCOUNT */}
            {activeTab === 'premium' && (
              <div className="flex flex-col gap-4 bg-[#161226]/80 p-5 rounded-2xl border border-purple-500/30">
                {authStage === 'idle' && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-wide">
                          Official Minecraft / Microsoft Premium Account
                        </span>
                        <span className="text-[11px] text-purple-300/80">
                          Authenticate securely via official Microsoft OAuth & Xbox Live
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleStartMicrosoftAuth}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 hover:from-purple-500 hover:via-pink-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2.5"
                    >
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 21 21" fill="none" aria-hidden="true">
                        <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                        <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                        <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                        <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                      </svg>
                      SIGN IN WITH MICROSOFT
                    </button>
                  </div>
                )}

                {/* AUTHORIZING STATE (INTERACTIVE WINDOW WAIT OR DEVICE CODE) */}
                {authStage === 'authorizing' && !deviceInfo && (
                  <div className="flex flex-col items-center gap-4 py-4 animate-fade-in text-center">
                    <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-pink-400 animate-pulse">
                      <RefreshCw className="w-6 h-6 animate-spin" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">
                        MICROSOFT SIGN-IN WINDOW OPEN
                      </h4>
                      <p className="text-xs text-purple-200/80 max-w-sm">
                        Sign in to your Microsoft account in the official popup window to verify Xbox Live & Minecraft Java ownership.
                      </p>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Waiting for Microsoft OAuth callback...
                    </div>
                  </div>
                )}

                {authStage === 'authorizing' && deviceInfo && (
                  <div className="flex flex-col items-center gap-4 py-2 animate-fade-in text-center">
                    <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-pink-400 animate-pulse">
                      <RefreshCw className="w-6 h-6 animate-spin" />
                    </div>

                    <div className="flex flex-col gap-1">
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">
                        AUTHORIZE MICROSOFT ACCOUNT
                      </h4>
                      <p className="text-xs text-purple-200/80 max-w-sm">
                        Please open the official Microsoft login page and enter your 8-digit device code:
                      </p>
                    </div>

                    {/* CODE BOX */}
                    <div className="flex items-center gap-3 bg-[#0d0b16] px-5 py-3 rounded-2xl border-2 border-pink-500/60 shadow-[0_0_20px_rgba(236,72,153,0.35)]">
                      <span className="font-mono font-black text-2xl tracking-widest text-pink-300">
                        {deviceInfo.user_code}
                      </span>
                      <button
                        onClick={copyUserCode}
                        className="p-2 rounded-xl bg-purple-900/40 hover:bg-purple-900/70 text-purple-200 transition-colors"
                        title="Copy Code"
                      >
                        {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <a
                      href={deviceInfo.verification_uri}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-glow-purple transition-all hover:scale-105"
                    >
                      <ExternalLink className="w-4 h-4" />
                      OPEN MICROSOFT LOGIN PAGE
                    </a>

                    <div className="text-[11px] text-slate-400 font-mono mt-1 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Listening for authorization approval...
                    </div>
                  </div>
                )}

                {/* SUCCESS SCREEN */}
                {authStage === 'success' && verifiedAccount && (
                  <div className="flex flex-col items-center gap-4 py-2 animate-fade-in text-center">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400 shadow-[0_0_25px_rgba(34,197,94,0.4)]">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-400 font-mono">
                        PREMIUM ACCOUNT VERIFIED
                      </span>
                      <h4 className="text-lg font-black text-white tracking-wide">
                        VORTEX PREMIUM ACCOUNT
                      </h4>
                    </div>

                    {/* PLAYER PROFILE CARD */}
                    <div className="flex items-center gap-4 bg-[#0e0c19] p-4 rounded-2xl border border-purple-500/30 w-full max-w-sm">
                      <img
                        src={verifiedAccount.avatarUrl || `https://mc-heads.net/avatar/${verifiedAccount.username}/128`}
                        alt={verifiedAccount.username}
                        className="w-14 h-14 rounded-xl border border-purple-400/50 bg-black/60 object-cover flex-shrink-0"
                      />
                      <div className="flex flex-col text-left min-w-0">
                        <span className="font-black text-sm text-white truncate">{verifiedAccount.username}</span>
                        <span className="text-[11px] text-amber-300 font-bold font-mono">ACCOUNT TYPE: PREMIUM</span>
                        <span className="text-[10px] text-emerald-400 font-mono">MINECRAFT JAVA: VERIFIED</span>
                        <span className="text-[10px] text-purple-300/60 font-mono truncate">UUID: {verifiedAccount.uuid}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full max-w-sm">
                      <button
                        onClick={() => {
                          setAccountModalOpen(false);
                          launchGame();
                        }}
                        className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black font-black text-xs uppercase tracking-wider transition-all shadow-glow-green flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-black" />
                        PLAY NOW
                      </button>
                      <button
                        onClick={() => {
                          setAuthStage('idle');
                          setVerifiedAccount(null);
                        }}
                        className="px-4 py-3 rounded-xl bg-[#1f1b33] hover:bg-[#2a2444] text-slate-200 font-bold text-xs uppercase tracking-wider transition-all"
                      >
                        MANAGE
                      </button>
                    </div>
                  </div>
                )}

                {/* NOT OWNED ERROR SCREEN */}
                {authStage === 'not_owned' && (
                  <div className="flex flex-col items-center gap-3 py-3 text-center animate-fade-in">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-400">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-black text-amber-300 uppercase tracking-wide">
                      MINECRAFT JAVA NOT OWNED
                    </h4>
                    <p className="text-xs text-slate-300 max-w-sm">
                      This Microsoft account does not have verified Minecraft Java ownership.
                    </p>
                    <button
                      onClick={() => {
                        setAuthStage('idle');
                        setAuthError(null);
                      }}
                      className="mt-2 px-6 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-900 text-purple-200 text-xs font-black uppercase tracking-wider border border-purple-500/40 transition-all"
                    >
                      TRY ANOTHER ACCOUNT
                    </button>
                  </div>
                )}

                {/* ERROR SCREEN */}
                {authStage === 'error' && (
                  <div className="flex flex-col items-center gap-3 py-3 text-center animate-fade-in">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500 flex items-center justify-center text-rose-400">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-black text-rose-300 uppercase tracking-wide">
                      AUTHENTICATION FAILED
                    </h4>
                    <p className="text-xs text-rose-200/80 max-w-sm">
                      {authError || 'An error occurred during authentication. Please retry.'}
                    </p>
                    <button
                      onClick={() => {
                        setAuthStage('idle');
                        setAuthError(null);
                      }}
                      className="mt-2 px-6 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-200 text-xs font-black uppercase tracking-wider border border-rose-500/40 transition-all"
                    >
                      RETRY AUTHENTICATION
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: ADD OFFLINE ACCOUNT */}
            {activeTab === 'offline' && (
              <form onSubmit={handleAddOffline} className="flex flex-col gap-3.5 bg-[#161226]/80 p-5 rounded-2xl border border-purple-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-white uppercase tracking-wide">
                    Create Offline Player Profile
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <input
                    type="text"
                    value={offlineName}
                    onChange={(e) => setOfflineName(e.target.value)}
                    placeholder="Enter offline username (3-16 characters)"
                    maxLength={16}
                    className="w-full bg-[#0d0b16] border border-purple-500/30 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 transition-colors font-mono"
                    required
                  />
                  <span className="text-[10px] text-slate-400">
                    Offline accounts operate locally for singleplayer and offline servers.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingOffline || !offlineName.trim()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-glow-purple flex items-center justify-center gap-2"
                >
                  <UserX className="w-4 h-4" />
                  ADD OFFLINE ACCOUNT
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
