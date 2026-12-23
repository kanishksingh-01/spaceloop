import React from 'react';
import { Booking } from '../../../../types';

interface BookingDetailModalsProps {
  booking: Booking;
  actionLoading: boolean;

  // Dispute modal
  showDisputeModal: boolean;
  setShowDisputeModal: (v: boolean) => void;
  disputeReason: string;
  setDisputeReason: (v: string) => void;
  disputing: boolean;
  onRaiseDispute: () => void;

  // Cancel modal
  showCancelModal: boolean;
  setShowCancelModal: (v: boolean) => void;
  cancelReasonInput: string;
  setCancelReasonInput: (v: string) => void;
  onConfirmCancel: () => void;

  // Photo lightbox
  previewPhoto: { url: string; title: string } | null;
  setPreviewPhoto: (v: { url: string; title: string } | null) => void;
}

export const BookingDetailModals: React.FC<BookingDetailModalsProps> = ({
  booking,
  actionLoading,
  showDisputeModal,
  setShowDisputeModal,
  disputeReason,
  setDisputeReason,
  disputing,
  onRaiseDispute,
  showCancelModal,
  setShowCancelModal,
  cancelReasonInput,
  setCancelReasonInput,
  onConfirmCancel,
  previewPhoto,
  setPreviewPhoto,
}) => {
  const depositHeld = Number(booking.deposit_held ?? booking.escrow_deposit_amount ?? 100);
  const totalPrice = Number(booking.total_price || 0);
  const spacePortion = Math.max(0, totalPrice - depositHeld);
  const subtotal = Math.round((spacePortion / 1.05) * 100) / 100;
  const platformFee = Math.round((spacePortion - subtotal) * 100) / 100;
  const estimatedRefund = Math.max(0, Math.round((totalPrice - platformFee) * 100) / 100);

  return (
    <>
      {/* Raise Dispute Modal */}
      {showDisputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation text-amber-400 text-xs" />
                <span>Raise Escrow Damage Dispute</span>
              </h3>
              <button
                onClick={() => setShowDisputeModal(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Disputing will hold the ₹100 deposit and escalate to SpaceLoop Trust & Safety with computer vision logs.
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Dispute Reason / Damage Description
              </label>
              <textarea
                rows={3}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="e.g. Appliance left running overnight, furniture damaged, or key unreturned..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onRaiseDispute}
                disabled={disputing || !disputeReason.trim()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition disabled:opacity-50"
              >
                {disputing ? 'Submitting...' : 'Submit Dispute'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Host Cancel Booking Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
                  <i className="fa-solid fa-ban text-sm" />
                </div>
                <h3 className="text-base font-bold text-white">Cancel Reservation #{booking.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <i className="fa-solid fa-xmark text-sm" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs leading-relaxed space-y-1">
              <div className="font-bold text-rose-200 flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation text-xs" />
                <span>Automatic Seeker Escrow Refund</span>
              </div>
              <p>
                Cancelling this booking will immediately refund ₹{estimatedRefund.toFixed(2)} to the seeker and release the ₹{depositHeld} UPI escrow deposit hold. This action is irreversible.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">Cancellation Reason</label>
              <select
                value={cancelReasonInput}
                onChange={(e) => setCancelReasonInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500/50 mb-2"
              >
                <option value="Host scheduling conflict">Host scheduling conflict</option>
                <option value="Premises maintenance or repair">Premises maintenance or repair</option>
                <option value="Safety or weather hazard">Safety or weather hazard</option>
                <option value="Space double-booked offline">Space double-booked offline</option>
                <option value="Other">Other / Specific reason below</option>
              </select>

              {cancelReasonInput === 'Other' && (
                <textarea
                  rows={2}
                  placeholder="Please specify reason for audit log..."
                  onChange={(e) => setCancelReasonInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500/50 mt-1"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={onConfirmCancel}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-lg shadow-rose-600/20 disabled:opacity-50"
              >
                {actionLoading && <i className="fa-solid fa-spinner animate-spin text-xs" />}
                <span>{actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Photo Zoom Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-camera text-slate-400" />
                <span className="text-sm font-bold text-white">{previewPhoto.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm transition"
              >
                ✕
              </button>
            </div>
            <div className="p-2 flex items-center justify-center bg-slate-950 rounded-2xl mt-3 overflow-hidden border border-slate-800">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.title}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
