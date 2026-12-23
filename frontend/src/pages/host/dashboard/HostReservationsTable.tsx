import React from 'react';
import { Booking } from '../../../types';

interface HostReservationsTableProps {
  hostBookings: Booking[];
  actionLoadingId: number | null;
  onAcceptBooking: (bookingId: number) => void;
  onRejectBooking: (bookingId: number) => void;
  onCancelBooking: (bookingId: number) => void;
}

export const HostReservationsTable: React.FC<HostReservationsTableProps> = ({
  hostBookings,
  actionLoadingId,
  onAcceptBooking,
  onRejectBooking,
  onCancelBooking,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 floating-container">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Incoming Reservations & Check-Ins</h2>
          <p className="text-xs text-slate-400">
            Verified student and professional seekers booked at your properties.
          </p>
        </div>
        <span className="text-xs font-bold text-slate-400">
          {hostBookings.length} total bookings
        </span>
      </div>

      {hostBookings.length === 0 ? (
        <div className="py-8 text-center text-slate-500 text-xs">
          No recent reservations logged yet. Incoming seeker bookings will appear here automatically.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Seeker</th>
                <th className="py-3 px-4">Space</th>
                <th className="py-3 px-4">Date & Slot</th>
                <th className="py-3 px-4">Earnings</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {hostBookings.map((bk) => {
                const status = bk.status || 'confirmed';
                const badgeClass =
                  status === 'pending'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    : status === 'confirmed'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : status === 'active'
                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                    : status === 'completed'
                    ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30';

                return (
                  <tr key={bk.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-400">#{bk.id}</td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {bk.user_name || (bk as any).seeker_name || 'Academic Seeker'}
                    </td>
                    <td className="py-3 px-4 text-slate-300">{bk.space_title || 'Micro-Space'}</td>
                    <td className="py-3 px-4 text-slate-400">
                      {bk.start_time ? new Date(bk.start_time).toLocaleDateString() : 'Today'}
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-400">
                      ₹{bk.total_price || (bk as any).amount || 150}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${badgeClass}`}>
                        {status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={actionLoadingId === bk.id}
                            onClick={() => onAcceptBooking(bk.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow disabled:opacity-50"
                          >
                            {actionLoadingId === bk.id ? '...' : '✓ Accept'}
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === bk.id}
                            onClick={() => onRejectBooking(bk.id)}
                            className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-[11px] transition disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </div>
                      ) : status === 'confirmed' ? (
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[11px] text-emerald-400/80 font-medium">Ready for check-in</span>
                          <button
                            type="button"
                            disabled={actionLoadingId === bk.id}
                            onClick={() => onCancelBooking(bk.id)}
                            className="px-2 py-0.5 rounded-lg border border-rose-500/30 hover:border-rose-500/60 bg-rose-500/5 hover:bg-rose-500/10 text-rose-300 hover:text-rose-200 text-[10px] font-semibold transition disabled:opacity-50"
                          >
                            {actionLoadingId === bk.id ? '...' : 'Cancel'}
                          </button>
                        </div>
                      ) : status === 'active' ? (
                        <span className="text-[11px] text-sky-400 font-medium inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" /> In session
                        </span>
                      ) : status === 'completed' ? (
                        <span className="text-[11px] text-slate-500">Checked out</span>
                      ) : (
                        <span className="text-[11px] text-rose-400/80">Declined</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
