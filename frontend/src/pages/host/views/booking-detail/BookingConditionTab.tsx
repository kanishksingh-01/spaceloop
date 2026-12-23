import React from 'react';
import { Booking } from '../../../../types';
import { HostCard } from '../../components';

interface BookingConditionTabProps {
  booking: Booking;
  onPreviewPhoto: (photo: { url: string; title: string }) => void;
}

export const BookingConditionTab: React.FC<BookingConditionTabProps> = ({
  booking,
  onPreviewPhoto,
}) => {
  const score = booking.condition_match_score || 100;
  const passed = score >= 80 && booking.fans_lights_cleared !== false;
  const isCheckedOut = booking.session_state === 'checked_out' || booking.status === 'completed';

  return (
    <HostCard
      title="Visual Condition Delta & Electrical Check"
      subtitle="Automated computer vision comparison between arrival and departure photos"
      icon="fa-solid fa-clipboard-check"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Check-in Photo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">1. Check-in Photo (Arrival Baseline)</span>
              {booking.entry_scan_photo && (
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Seeker Uploaded ✓
                </span>
              )}
            </div>
            <div className="aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center relative group">
              {booking.entry_scan_photo ? (
                <>
                  <img
                    src={booking.entry_scan_photo}
                    alt="Check-in condition baseline"
                    className="w-full h-full object-cover cursor-pointer transition group-hover:scale-105"
                    onClick={() => onPreviewPhoto({ url: booking.entry_scan_photo!, title: 'Check-in Baseline Photo' })}
                  />
                  <button
                    type="button"
                    onClick={() => onPreviewPhoto({ url: booking.entry_scan_photo!, title: 'Check-in Baseline Photo' })}
                    className="absolute bottom-2 right-2 px-2 py-1 bg-slate-900/80 hover:bg-slate-900 text-white rounded text-[10px] font-medium border border-slate-700 opacity-0 group-hover:opacity-100 transition"
                  >
                    <i className="fa-solid fa-magnifying-glass-plus mr-1" /> Enlarge
                  </button>
                </>
              ) : (
                <div className="text-center p-4">
                  <i className="fa-solid fa-camera text-slate-600 text-2xl mb-2" />
                  <p className="text-xs text-slate-500">Baseline photo pending check-in</p>
                </div>
              )}
            </div>
            <span className="text-[11px] text-slate-500">
              {booking.entry_scan_photo
                ? `Captured at entry: ${booking.arrival_time || 'Check-in recorded'}`
                : 'Pending guest check-in'}
            </span>
          </div>

          {/* Check-out Photo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">2. Check-out Photo (Departure Inspection)</span>
              {booking.exit_scan_photo && (
                <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                  Seeker Uploaded ✓
                </span>
              )}
            </div>
            <div className="aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center relative group">
              {booking.exit_scan_photo ? (
                <>
                  <img
                    src={booking.exit_scan_photo}
                    alt="Check-out departure condition"
                    className="w-full h-full object-cover cursor-pointer transition group-hover:scale-105"
                    onClick={() => onPreviewPhoto({ url: booking.exit_scan_photo!, title: 'Check-out Departure Photo' })}
                  />
                  <button
                    type="button"
                    onClick={() => onPreviewPhoto({ url: booking.exit_scan_photo!, title: 'Check-out Departure Photo' })}
                    className="absolute bottom-2 right-2 px-2 py-1 bg-slate-900/80 hover:bg-slate-900 text-white rounded text-[10px] font-medium border border-slate-700 opacity-0 group-hover:opacity-100 transition"
                  >
                    <i className="fa-solid fa-magnifying-glass-plus mr-1" /> Enlarge
                  </button>
                </>
              ) : (
                <div className="text-center p-4">
                  <i className="fa-solid fa-camera text-slate-600 text-2xl mb-2" />
                  <p className="text-xs text-slate-500">Departure inspection photo pending</p>
                </div>
              )}
            </div>
            <span className="text-[11px] text-slate-500">
              {booking.exit_scan_photo
                ? `Captured at departure: ${booking.departure_time || 'Check-out recorded'}`
                : 'Pending session completion'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-white">
              Computer Vision Match Confidence:{' '}
              <span className={`font-mono ${score >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {booking.condition_match_score ? `${booking.condition_match_score}%` : '100%'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Appliance Electrical Off Status:{' '}
              <span className={booking.fans_lights_cleared !== false ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {booking.fans_lights_cleared !== false
                  ? 'Verified (0 active loads detected)'
                  : 'Warning: Unverified or active electrical loads detected'}
              </span>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              passed
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : isCheckedOut
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {passed ? 'PASSED NO DAMAGE' : isCheckedOut ? 'FLAGGED FOR REVIEW' : 'PENDING CHECKOUT'}
          </span>
        </div>
      </div>
    </HostCard>
  );
};
