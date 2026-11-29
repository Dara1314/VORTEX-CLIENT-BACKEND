import React, { useState } from 'react';
import { useLauncherStore } from '../store/useLauncherStore';
import { X, UserPlus, Check, Trash2, Shield, LogIn } from 'lucide-react';

export const AccountModal: React.FC = () => {
  const {
    accountModalOpen,
    setAccountModalOpen,
    accounts,
    selectedAccount,
    selectAccount,
    addOfflineAccount,
    removeAccount,
  } = useLauncherStore();

  const [newUsername, setNewUsername] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  if (!accountModalOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    await addOfflineAccount(newUsername.trim());
    setNewUsername('');
    setShowAddForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="w-full max-w-md bg-[#12101C] border border-purple-500/40 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-purple-500/20 bg-purple-950/40">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-pink-400" />
            <h3 className="font-extrabold text-sm text-white">MINECRAFT ACCOUNTS</h3>
          </div>
          <button
            onClick={() => setAccountModalOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            {accounts.map((acc) => {
              const isSelected = selectedAccount?.id === acc.id;

              return (
                <div
                  key={acc.id}
                  onClick={() => selectAccount(acc.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-purple-950/60 border-purple-500 shadow-glow-purple'
                      : 'bg-[#181626]/70 border-purple-500/10 hover:border-purple-500/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={acc.avatarUrl || 'https://mc-heads.net/avatar/Brendan'}
                      alt={acc.username}
                      className="w-9 h-9 rounded-lg border border-purple-400/40 bg-black/40"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://mc-heads.net/avatar/MHF_Steve';
                      }}
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">{acc.username}</span>
                        {isSelected && (
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-mono border border-emerald-500/30">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-purple-300/70 font-mono">
                        {acc.type.toUpperCase()} • {acc.rank}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isSelected ? (
                      <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeAccount(acc.id);
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1.5 transition-colors"
                        title="Remove Account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Account Section */}
          {showAddForm ? (
            <form onSubmit={handleAdd} className="flex flex-col gap-2.5 p-3 rounded-xl bg-purple-950/20 border border-purple-500/30">
              <span className="text-xs font-bold text-purple-300">Add Offline / Dev Account</span>
              <input
                type="text"
                placeholder="Enter Minecraft Username (e.g. Alex)"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full bg-[#0B0B10] border border-purple-500/40 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
                autoFocus
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs py-1.5 rounded-lg transition-colors"
                >
                  Save Profile
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddForm(true)}
                className="flex-1 flex items-center justify-center gap-2 bg-[#1b172a] hover:bg-purple-900/30 border border-purple-500/30 text-purple-300 hover:text-white text-xs font-bold py-2 rounded-xl transition-all"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Offline Account</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
