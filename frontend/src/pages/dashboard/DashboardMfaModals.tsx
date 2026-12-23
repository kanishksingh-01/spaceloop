import React from 'react';
import { User } from '../../types';

interface DashboardMfaModalsProps {
  userState: User | null;
  resendingEmail: boolean;
  onResendEmail: () => void;

  // Enroll modal
  showMfaEnrollModal: boolean;
  setShowMfaEnrollModal: (v: boolean) => void;
  mfaEnrollStep: 'scan' | 'recovery';
  mfaSetupData: { secret: string; otpauth_uri: string; qr_code: string; setup_token: string } | null;
  mfaEnrollCode: string;
  setMfaEnrollCode: (v: string) => void;
  mfaEnrollRecoveryCodes: string[];
  mfaEnrollLoading: boolean;
  mfaEnrollError: string | null;
  setMfaEnrollError: (v: string | null) => void;
  mfaCopyStatus: string | null;
  setMfaCopyStatus: (v: string | null) => void;
  onConfirmMfaEnrollment: () => void;

  // Disable modal
  showDisableMfaModal: boolean;
  setShowDisableMfaModal: (v: boolean) => void;
  disablePassword: string;
  setDisablePassword: (v: string) => void;
  disableCode: string;
  setDisableCode: (v: string) => void;
  disableRecoveryCode: string;
  setDisableRecoveryCode: (v: string) => void;
  disableUseRecovery: boolean;
  setDisableUseRecovery: (v: boolean) => void;
  disableLoading: boolean;
  disableError: string | null;
  setDisableError: (v: string | null) => void;
  disableSuccess: string | null;
  setDisableSuccess: (v: string | null) => void;
  onConfirmDisableMfa: () => void;
}

export const DashboardMfaModals: React.FC<DashboardMfaModalsProps> = ({
  userState,
  resendingEmail,
  onResendEmail,
  showMfaEnrollModal,
  setShowMfaEnrollModal,
  mfaEnrollStep,
  mfaSetupData,
  mfaEnrollCode,
  setMfaEnrollCode,
  mfaEnrollRecoveryCodes,
  mfaEnrollLoading,
  mfaEnrollError,
  setMfaEnrollError,
  mfaCopyStatus,
  setMfaCopyStatus,
  onConfirmMfaEnrollment,
  showDisableMfaModal,
  setShowDisableMfaModal,
  disablePassword,
  setDisablePassword,
  disableCode,
  setDisableCode,
  disableRecoveryCode,
  setDisableRecoveryCode,
  disableUseRecovery,
  setDisableUseRecovery,
  disableLoading,
  disableError,
  setDisableError,
  disableSuccess,
  setDisableSuccess,
  onConfirmDisableMfa,
}) => {
  return (
    <>
      {/* MFA ENROLLMENT MODAL */}
      {showMfaEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-indigo-500/30 text-white w-full max-w-lg rounded-3xl floating-panel overflow-hidden my-6 transition-all">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  🔐 Security Enrollment
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {mfaEnrollStep === 'recovery' ? 'Backup Recovery Codes' : 'Two-Factor Authentication Setup'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowMfaEnrollModal(false);
                  setMfaEnrollError(null);
                  setMfaCopyStatus(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {mfaEnrollError && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-2.5">
                  <span className="text-rose-400 text-sm">⚠️</span>
                  <p className="text-xs text-rose-300 font-medium">{mfaEnrollError}</p>
                </div>
              )}

              {!userState?.is_email_verified ? (
                <div className="space-y-4 py-2">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 text-2xl mx-auto shadow-inner">
                    ✉️
                  </div>
                  <div className="text-center">
                    <h4 className="text-base font-bold text-white mb-1">Email Verification Required</h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      In accordance with SpaceLoop security standards, MFA enrollment is blocked until your email address (
                      <span className="text-white font-mono">{userState?.email}</span>) is verified.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      onClick={onResendEmail}
                      disabled={resendingEmail}
                      className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
                    >
                      {resendingEmail ? 'Sending Link...' : 'Send Verification Email Link →'}
                    </button>
                    <button
                      onClick={() => setShowMfaEnrollModal(false)}
                      className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : mfaEnrollStep === 'scan' ? (
                <div className="space-y-4">
                  {mfaEnrollLoading && !mfaSetupData ? (
                    <div className="py-12 flex flex-col items-center justify-center">
                      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
                      <p className="text-xs text-slate-400">Generating cryptographic TOTP key...</p>
                    </div>
                  ) : mfaSetupData ? (
                    <>
                      <div className="text-center">
                        <p className="text-xs text-slate-400">
                          Scan the QR code below with your authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, or Authy):
                        </p>
                      </div>

                      <div className="flex justify-center py-2">
                        <img
                          src={mfaSetupData.qr_code}
                          alt="SpaceLoop MFA QR Code"
                          className="w-48 h-48 rounded-2xl p-2 bg-white shadow-xl"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1 text-center">
                          Or enter this secret key manually into your app:
                        </label>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                          <code className="text-xs font-mono text-indigo-300 flex-1 text-center tracking-wider select-all break-all">
                            {mfaSetupData.secret}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(mfaSetupData.secret);
                              setMfaCopyStatus('Copied!');
                              setTimeout(() => setMfaCopyStatus(null), 2000);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 text-[10px] font-bold shrink-0 transition"
                          >
                            {mfaCopyStatus || 'Copy'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-white mb-1.5 text-center">
                          Enter the 6-digit code from your app to verify setup:
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          autoFocus
                          value={mfaEnrollCode}
                          onChange={(e) => setMfaEnrollCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="000000"
                          className="w-full text-center tracking-[0.4em] text-2xl font-mono px-4 py-3 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="pt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setShowMfaEnrollModal(false)}
                          className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={onConfirmMfaEnrollment}
                          disabled={mfaEnrollLoading || mfaEnrollCode.length !== 6}
                          className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/25"
                        >
                          {mfaEnrollLoading ? 'Activating...' : 'Verify & Enable MFA →'}
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-2.5">
                    <span className="text-amber-400 text-base">⚠️</span>
                    <div className="text-xs text-amber-300">
                      <strong>Save your backup codes now:</strong> If you lose access to your authenticator app, these single-use recovery codes are the only way to recover your account. Each code can be used at most once. They will not be displayed again.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 p-4 bg-slate-950 border border-slate-800 rounded-2xl">
                    {mfaEnrollRecoveryCodes.map((rc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 font-mono text-xs text-indigo-300 py-1 px-2 rounded bg-slate-900 border border-slate-800/80"
                      >
                        <span className="text-slate-500 text-[10px] w-4">{idx + 1}.</span>
                        <span className="font-bold tracking-wider">{rc}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(mfaEnrollRecoveryCodes.join('\n'));
                        setMfaCopyStatus('All 10 codes copied to clipboard!');
                        setTimeout(() => setMfaCopyStatus(null), 3000);
                      }}
                      className="w-full sm:flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                    >
                      {mfaCopyStatus || '📋 Copy All 10 Codes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMfaEnrollModal(false)}
                      className="w-full sm:flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/25"
                    >
                      I Have Saved My Codes ✓
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MFA DISABLE MODAL */}
      {showDisableMfaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-rose-500/30 text-white w-full max-w-md rounded-3xl floating-panel overflow-hidden my-6 transition-all">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  ⚠️ Security Deactivation
                </span>
                <h3 className="text-lg font-bold text-white mt-1">Disable Two-Factor Authentication</h3>
              </div>
              <button
                onClick={() => {
                  setShowDisableMfaModal(false);
                  setDisableError(null);
                  setDisableSuccess(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {disableError && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-2.5">
                  <span className="text-rose-400 text-sm">⚠️</span>
                  <p className="text-xs text-rose-300 font-medium">{disableError}</p>
                </div>
              )}

              {disableSuccess && (
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-start gap-2.5">
                  <span className="text-emerald-400 text-sm">✓</span>
                  <p className="text-xs text-emerald-300 font-medium">{disableSuccess}</p>
                </div>
              )}

              <p className="text-xs text-slate-400">
                To disable two-factor authentication, verify your account password and either your current 6-digit TOTP code or a single-use backup recovery code.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Account Password</label>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-rose-500 transition"
                  required
                />
              </div>

              {!disableUseRecovery ? (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">6-Digit Authenticator Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full text-center tracking-[0.3em] font-mono text-lg px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-rose-500 transition"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Single-Use Backup Recovery Code</label>
                  <input
                    type="text"
                    value={disableRecoveryCode}
                    onChange={(e) => setDisableRecoveryCode(e.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX"
                    className="w-full text-center font-mono text-sm px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-rose-500 transition uppercase"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDisableUseRecovery(!disableUseRecovery);
                    setDisableError(null);
                  }}
                  className="text-indigo-400 hover:underline font-medium"
                >
                  {disableUseRecovery ? '← Use 6-digit TOTP code' : '🔑 Use a backup recovery code instead'}
                </button>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowDisableMfaModal(false)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirmDisableMfa}
                  disabled={
                    disableLoading ||
                    !disablePassword ||
                    (!disableUseRecovery ? disableCode.length !== 6 : !disableRecoveryCode.trim())
                  }
                  className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs transition shadow-lg shadow-rose-600/25"
                >
                  {disableLoading ? 'Verifying...' : 'Confirm Deactivation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
