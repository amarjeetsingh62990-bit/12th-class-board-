import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ShieldAlert, Mail, Lock, X, ShieldCheck } from 'lucide-react';
import { AppLogo, APP_NAME } from './AppLogo';

export const AdminGateModal: React.FC = () => {
  const { adminGateOpen, setAdminGateOpen, verifyAndUnlockAdmin, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Always reset inputs whenever the gate modal opens so credentials are never cached
  useEffect(() => {
    if (adminGateOpen) {
      setEmail('');
      setPassword('');
      setErrorMsg('');
    }
  }, [adminGateOpen]);

  if (!adminGateOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      const msg = 'Access Denied! Invalid Admin Email or Password.';
      setErrorMsg(msg);
      showToast(msg, 'error');
      return;
    }

    const ok = verifyAndUnlockAdmin(email, password);
    if (!ok) {
      setErrorMsg('Access Denied! Invalid Admin Email or Password.');
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm bg-slate-900 border border-amber-500/40 rounded-3xl p-6 text-slate-100 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AppLogo className="w-11 h-11 border border-amber-400/50 shadow" />
            <div>
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                <ShieldCheck className="w-3.5 h-3.5" /> {APP_NAME}
              </div>
              <h3 className="font-extrabold text-sm text-white leading-snug">
                Master Admin Verification / Login
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminGateOpen(false)}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
            aria-label="Close Admin Verification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Enter authorized Master Admin credentials to unlock the Admin Dashboard.
        </p>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" autoComplete="off">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="email"
                autoComplete="off"
                placeholder="Enter Master Admin Email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Password / PIN</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Enter Admin Password / PIN"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAdminGateOpen(false)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold shadow-lg shadow-amber-600/25 transition-all"
            >
              Login to Admin Panel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
