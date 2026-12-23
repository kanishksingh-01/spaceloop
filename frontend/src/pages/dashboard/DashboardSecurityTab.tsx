import React from 'react';
import { View, Text } from 'react-native';
import { User } from '../../types';

interface DashboardSecurityTabProps {
  userState: User | null;
  resendingEmail: boolean;
  emailNotice: string | null;
  onResendEmail: () => void;
  onStartMfaEnrollment: () => void;
  onOpenDisableMfaModal: () => void;
}

export const DashboardSecurityTab: React.FC<DashboardSecurityTabProps> = ({
  userState,
  resendingEmail,
  emailNotice,
  onResendEmail,
  onStartMfaEnrollment,
  onOpenDisableMfaModal,
}) => {
  return (
    <View className="space-y-6">
      <View className="flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <View>
          <Text className="text-xl font-bold text-white">Account Security & Authentication</Text>
          <Text className="text-xs text-slate-400 mt-0.5">
            Manage your Multi-Factor Authentication (MFA), email verification gate, and security credentials.
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View
            className={`px-3 py-1 rounded-full border ${
              userState?.mfa_enabled ? 'bg-emerald-500/20 border-emerald-500/40' : 'bg-slate-800 border-slate-700'
            }`}
          >
            <Text className={`text-xs font-bold ${userState?.mfa_enabled ? 'text-emerald-300' : 'text-slate-400'}`}>
              {userState?.mfa_enabled ? '🔐 MFA Protected' : '🔓 Single-Factor Only'}
            </Text>
          </View>
        </View>
      </View>

      {/* Email Verification Card */}
      <View className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                userState?.is_email_verified
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
              }`}
            >
              {userState?.is_email_verified ? '✓' : '✉️'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">Email Address Verification</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    userState?.is_email_verified
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {userState?.is_email_verified ? 'Verified' : 'Unverified'}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono">
                {userState?.email || 'No email registered'}
              </div>
            </div>
          </div>

          {!userState?.is_email_verified && (
            <button
              onClick={onResendEmail}
              disabled={resendingEmail}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shrink-0"
            >
              {resendingEmail ? 'Sending Link...' : 'Send Verification Email →'}
            </button>
          )}
        </div>

        {emailNotice && (
          <div className="p-3.5 bg-slate-950 border border-indigo-500/30 rounded-xl text-xs text-indigo-300">
            {emailNotice}
          </div>
        )}

        {!userState?.is_email_verified && (
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-2.5">
            <span className="text-amber-400 text-sm mt-0.5">⚠️</span>
            <div className="text-xs text-amber-300">
              <strong>Email Verification Gate:</strong> Multi-Factor Authentication requires a verified email address to prevent account lockouts and protect recovery paths. Please verify your email before enrolling in TOTP MFA.
            </div>
          </div>
        )}
      </View>

      {/* TOTP Multi-Factor Authentication Card */}
      <View className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                userState?.mfa_enabled
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
              }`}
            >
              🔐
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">Two-Factor Authentication (TOTP)</span>
                <span
                  className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                    userState?.mfa_enabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {userState?.mfa_enabled ? 'Active (RFC 6238)' : 'Disabled'}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Standard Time-based One-Time Passwords compatible with Google Authenticator, Microsoft Authenticator, and 1Password.
              </div>
            </div>
          </div>

          {userState?.mfa_enabled ? (
            <button
              onClick={onOpenDisableMfaModal}
              className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs transition shrink-0"
            >
              Disable Two-Factor Authentication
            </button>
          ) : (
            <button
              onClick={onStartMfaEnrollment}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/25 shrink-0"
            >
              Enable Two-Factor Authentication →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <div className="text-base mb-1">📱</div>
            <div className="text-xs font-bold text-white mb-1">Authenticator App Support</div>
            <div className="text-[11px] text-slate-400 leading-relaxed">
              Uses standard RFC 6238 TOTP protocols. Works offline with Google Authenticator, Microsoft Authenticator, and Bitwarden.
            </div>
          </div>
          <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <div className="text-base mb-1">🛡️</div>
            <div className="text-xs font-bold text-white mb-1">Encrypted At Rest</div>
            <div className="text-[11px] text-slate-400 leading-relaxed">
              TOTP secrets are encrypted with Fernet symmetric cryptography and are never returned in public user profiles or APIs.
            </div>
          </div>
          <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <div className="text-base mb-1">🔑</div>
            <div className="text-xs font-bold text-white mb-1">Single-Use Backup Codes</div>
            <div className="text-[11px] text-slate-400 leading-relaxed">
              10 single-use recovery codes are issued upon enrollment so you never lose access if your mobile device is unavailable.
            </div>
          </div>
        </div>
      </View>
    </View>
  );
};
