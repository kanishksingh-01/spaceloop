import React from 'react';
import { Booking } from '../../types';
import { DEFAULT_DEMO_ROOM_PHOTO, TimerState } from './types';

interface SessionDigitalPassCardProps {
  booking: Booking;
  accessMode: 'qr' | 'keybox';
  setAccessMode: (mode: 'qr' | 'keybox') => void;
  keyboxPin: string;
  isCheckedIn: boolean;
  isCompleted: boolean;
  entryPhoto: string;
  setEntryPhoto: (url: string) => void;
  entryFileInputRef: React.RefObject<HTMLInputElement>;
  handleEntryPhotoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCheckIn: () => void;
  actionLoading: boolean;
  timer: TimerState;
  t: (key: string) => string;
}

export const SessionDigitalPassCard: React.FC<SessionDigitalPassCardProps> = ({
  booking,
  accessMode,
  setAccessMode,
  keyboxPin,
  isCheckedIn,
  isCompleted,
  entryPhoto,
  setEntryPhoto,
  entryFileInputRef,
  handleEntryPhotoSelect,
  handleCheckIn,
  actionLoading,
  timer,
  t,
}) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{t('hero.zeroHardwareBadge')}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {t('dashboard.digitalDoorPassTitle')}
          </h2>
          <p className="text-xs text-slate-400 mt-1">{t('dashboard.scanQrAtDoor')}</p>
        </div>

        {/* Mode Toggle */}
        <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-2xl shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAccessMode('qr')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              accessMode === 'qr' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>📱</span>
            <span>{t('dashboard.openDoorPass')}</span>
          </button>
          <button
            type="button"
            onClick={() => setAccessMode('keybox')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              accessMode === 'keybox' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🔑</span>
            <span>{t('host.accessSecurity')}</span>
          </button>
        </div>
      </div>

      {/* Mode Content */}
      {accessMode === 'qr' ? (
        <div className="flex flex-col items-center text-center py-4">
          <div className="aspect-square w-52 sm:w-60 bg-white p-5 rounded-3xl shadow-2xl flex flex-col items-center justify-center border-4 border-slate-800/20 mb-6 shrink-0">
            <div className="w-full h-full border-4 border-dashed border-slate-900 rounded-2xl flex flex-col items-center justify-center p-3 text-center">
              <span className="text-4xl mb-2">📱</span>
              <span className="text-xs font-mono font-black text-slate-950 break-all px-2 leading-tight">
                {booking.qr_code_hash || booking.room_qr_token || `SPL-PASS-${booking.id}`}
              </span>
              <div className="mt-3 px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-200">
                <span className="text-xs font-mono font-bold text-indigo-700">
                  {t('dashboard.pinCodeLabel')}: {booking.arrival_pin || '4821'}
                </span>
              </div>
              <span className="text-[9px] text-slate-500 font-medium mt-2">{t('hero.sec52Badge')}</span>
            </div>
          </div>

          <div className="space-y-1.5 max-w-sm">
            <div className="text-sm font-mono font-bold text-white">
              {t('booking.bookingIdLabel')} #{booking.id}
            </div>
            <div className="text-xs text-slate-400">
              {t('dashboard.scanQrAtDoor')}{' '}
              <span className="font-mono text-indigo-400 font-bold">{booking.arrival_pin || '4821'}</span>.
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-xl mx-auto bg-slate-950 border border-amber-500/30 rounded-2xl p-6 space-y-4 my-2 text-left">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-lg">🔐</span>
              <span className="text-sm font-bold text-amber-300">{t('host.accessSecurity')}</span>
            </div>
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/30 font-mono text-xs font-black text-amber-300">
              {t('dashboard.pinCodeLabel')}: {keyboxPin}
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <div className="font-bold text-white">{t('session.wifiDetails')}:</div>
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800/80 space-y-2">
              <p>1. {t('dashboard.rulesReminder')}</p>
              <p>
                2. PIN: <span className="font-mono text-amber-300 font-bold">{keyboxPin}</span>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Geofence Check-in Button or Active Indicator */}
      <div className="mt-6 pt-6 border-t border-slate-800/80 max-w-xl mx-auto">
        {!isCheckedIn && !isCompleted ? (
          <div className="space-y-4">
            {booking.status === 'pending' ? (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-center space-y-1.5">
                <div className="text-amber-400 font-bold text-sm flex items-center justify-center gap-1.5">
                  <span>⏳</span> {t('verify.pendingReviewBadge')}
                </div>
                <p className="text-xs text-slate-400">{t('booking.processingPayment')}</p>
              </div>
            ) : (
              <>
                <div className="bg-slate-950/90 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 space-y-3 text-left">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="text-base sm:text-lg">📸</span>
                      <h4 className="text-xs sm:text-sm font-bold text-white">Baseline Entry Inspection Photo</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                      Required for ₹100 Refund
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Snap or select a photo of the workspace upon arrival. This establishes the initial condition baseline to guarantee instant ₹100 micro-escrow return upon vacating.
                  </p>

                  {entryPhoto ? (
                    <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/50 bg-slate-900 group">
                      <img
                        src={entryPhoto}
                        alt="Entry Baseline Preview"
                        className="w-full h-44 sm:h-52 object-cover rounded-xl"
                      />
                      <div className="absolute top-3 left-3 px-3 py-1 bg-emerald-950/90 border border-emerald-500/40 rounded-full text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-md">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>✓ Baseline Ready</span>
                      </div>
                      <div className="absolute bottom-3 right-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => entryFileInputRef.current?.click()}
                          className="px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 shadow-lg backdrop-blur-md transition cursor-pointer"
                        >
                          🔄 Retake / Change
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => entryFileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-700 hover:border-indigo-500/60 rounded-2xl p-5 text-center cursor-pointer transition bg-slate-900/40 hover:bg-slate-900/80 group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto text-xl mb-2 group-hover:scale-105 transition">
                        📷
                      </div>
                      <div className="text-xs font-bold text-slate-200">Tap to Snap or Upload Baseline Photo</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Supports camera capture or gallery upload (JPG, PNG, WEBP)
                      </div>
                    </div>
                  )}

                  <input
                    type="file"
                    ref={entryFileInputRef}
                    accept="image/*"
                    capture="environment"
                    onChange={handleEntryPhotoSelect}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[10px] text-slate-500">Quick demo samples:</span>
                    <button
                      type="button"
                      onClick={() => setEntryPhoto(DEFAULT_DEMO_ROOM_PHOTO)}
                      className="px-2.5 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg text-[10px] font-medium text-slate-300 transition cursor-pointer"
                    >
                      ✨ Clean Workstation
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEntryPhoto(
                          'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80'
                        )
                      }
                      className="px-2.5 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg text-[10px] font-medium text-slate-300 transition cursor-pointer"
                    >
                      📚 Study Desk Pod
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-center">
                  <span className="text-xs text-indigo-300 font-medium">
                    📍 {t('dashboard.gpsGeofenceNotice')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={actionLoading || timer.phase === 'upcoming'}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-2xl text-white font-extrabold text-base shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5"
                >
                  <span>📍</span>
                  <span>
                    {actionLoading
                      ? t('common.loading')
                      : timer.phase === 'upcoming'
                      ? `${t('dashboard.sessionStart')} (${timer.displayText})`
                      : 'Record Baseline Photo & Unlock Door'}
                  </span>
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center flex items-center justify-center gap-2">
            <span className="text-emerald-400 font-bold">✓</span>
            <span className="text-sm font-bold text-emerald-300">
              {t('session.doorUnlockedToast')} • {t('dashboard.gpsGeofenceNotice')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
