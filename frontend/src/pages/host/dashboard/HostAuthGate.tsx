import React from 'react';
import { User } from '../../../types';

interface HostAuthGateProps {
  currentUser: User | null;
  onNavigate: (path: string) => void;
  onOpenHostAuthModal: () => void;
}

export const HostAuthGate: React.FC<HostAuthGateProps> = ({
  currentUser,
  onNavigate,
  onOpenHostAuthModal,
}) => {
  return (
    <div className="min-h-screen bg-slate-950 text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
            🏡 SpaceLoop Host Management Portal
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Property Owner & Host Portal
          </h1>
          <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
            Monetize unutilized residential or commercial space securely under Section 52 of the Indian Easements Act with automated electricity billing audits and NPCI bank payouts.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-6 sm:p-10 floating-container space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 text-2xl shrink-0">
              🛡️
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">
                Host Authentication & Property KYC Required
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                To protect students and property owners alike, access to space listing, pricing controls, and daily UPI payouts is strictly reserved for verified hosts.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 floating-interactive">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <span>⚡ 1. State Discom Electricity Verification</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                We cross-reference the property's Consumer Account (CA#) against State Electricity Board (BBPS) records to confirm physical possession and utility standing.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 floating-interactive">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <span>🏦 2. NPCI ₹1 Penny Drop Bank Validation</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Instant ₹1 penny drop to the host's UPI VPA confirms legal beneficiary account ownership before any seeker payouts or deposits are collected.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              {currentUser ? (
                <span>
                  Currently signed in as <span className="text-white font-semibold">{currentUser.email}</span> (Seeker account).
                </span>
              ) : (
                <span>Sign in with your host credentials or complete a 60-second host registration.</span>
              )}
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition text-center"
              >
                Go to Seeker Portal
              </button>
              <button
                type="button"
                onClick={onOpenHostAuthModal}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs transition shadow-lg shadow-amber-500/20 text-center"
              >
                {currentUser ? 'Upgrade Account to Host →' : 'Sign In as Host / Register Property →'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 floating-interactive">
            <div className="text-2xl font-black text-amber-400">88%</div>
            <div className="text-xs font-bold text-slate-200 mt-1">Host Payout Retention</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Lowest platform take-rate in India</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 floating-interactive">
            <div className="text-2xl font-black text-emerald-400">T+0</div>
            <div className="text-xs font-bold text-slate-200 mt-1">Instant Daily UPI Payouts</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Direct into your verified bank account</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 floating-interactive">
            <div className="text-2xl font-black text-indigo-400">Sec 52</div>
            <div className="text-xs font-bold text-slate-200 mt-1">Indian Easements License</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Strict tenancy & eviction exclusion</div>
          </div>
        </div>
      </div>
    </div>
  );
};
