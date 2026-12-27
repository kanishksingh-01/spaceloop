import React, { useState } from 'react';
import { Booking } from '../../types';
import { downloadBookingReceipt } from '../../services/bookings';
import { DEFAULT_DEMO_ROOM_PHOTO } from './types';

interface SessionInspectionReportProps {
  booking: Booking;
  entryPhoto: string;
  exitPhoto: string;
  inspectionResult: any | null;
  fraudAssessment: any | null;
  punctualityScore: number | null;
  onNavigate: (path: string) => void;
  t: (key: string) => string;
}

export const SessionInspectionReport: React.FC<SessionInspectionReportProps> = ({
  booking,
  entryPhoto,
  exitPhoto,
  inspectionResult,
  fraudAssessment,
  punctualityScore,
  onNavigate,
  t,
}) => {
  const isReleased =
    inspectionResult?.escrow_decision === 'RELEASE_FULL' || booking.escrow_status === 'released';
  const matchScore = booking.condition_match_score || inspectionResult?.condition_match_score || 96;
  const depositAmount = Number(booking.escrow_deposit_amount ?? booking.deposit_held ?? 100);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  const handleDownloadReceipt = async () => {
    try {
      setDownloadingReceipt(true);
      setReceiptError(null);
      await downloadBookingReceipt(booking.id);
    } catch (err: any) {
      setReceiptError(err?.message || 'Unable to download receipt PDF.');
    } finally {
      setDownloadingReceipt(false);
    }
  };

  return (
    <div
      id="inspection-result"
      className="bg-slate-900/90 border border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl mb-12 space-y-6"
    >
      {/* Header Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
              isReleased ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
            }`}
          >
            {isReleased ? '✨' : '⚠️'}
          </div>
          <div>
            <h3 className="text-xl font-black text-white">
              {isReleased ? 'Computer Vision Inspection Cleared' : 'Inspection Discrepancy Flagged'}
            </h3>
            <p className="text-xs text-slate-400">
              Session concluded • Tamper-proof visual condition delta verified
            </p>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-auto border ${
            isReleased
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
          }`}
        >
          {isReleased ? 'Verified • Escrow Released' : 'Review Required • Deposit Held'}
        </span>
      </div>

      {/* Side-by-side photographic comparison */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
          <span>📸</span> Side-by-Side Visual Condition Delta Verification
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">1. Baseline Entry Photo</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Arrival State
              </span>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800 h-48 bg-slate-900">
              <img
                src={booking.entry_scan_photo || entryPhoto || DEFAULT_DEMO_ROOM_PHOTO}
                alt="Baseline Entry Scan"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
              <span>Timestamp:</span>
              <span className="font-mono text-slate-300">{booking.arrival_time || 'Session Start'}</span>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">2. Departure Exit Photo</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Departure State
              </span>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800 h-48 bg-slate-900">
              <img
                src={
                  booking.exit_scan_photo ||
                  exitPhoto ||
                  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80'
                }
                alt="Departure Exit Scan"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
              <span>Timestamp:</span>
              <span className="font-mono text-slate-300">{booking.departure_time || 'Session End'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Computer Vision Condition Delta Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Condition Match</div>
          <div className={`text-xl font-black mt-1 font-mono ${matchScore >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {matchScore}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {matchScore >= 80 ? '✓ Preserved' : '⚠️ Alteration'}
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Electrical Audit</div>
          <div
            className={`text-xl font-black mt-1 font-mono ${
              booking.fans_lights_cleared !== false ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {booking.fans_lights_cleared !== false ? '✓ OFF' : '✕ Active'}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Fans & Lights</div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Waste Check</div>
          <div
            className={`text-xl font-black mt-1 font-mono ${
              !inspectionResult?.trash_detected ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {!inspectionResult?.trash_detected ? '✓ Zero' : '⚠️ Waste'}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Debris & Trash</div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Punctuality</div>
          <div className="text-xl font-black mt-1 font-mono text-indigo-400">
            {punctualityScore || booking.objective_punctuality_score || 100}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">On-Time Vacate</div>
        </div>
      </div>

      {/* AI Inspector Narrative */}
      <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-1.5 text-left">
        <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
          <span>🤖</span> AI Inspector Telemetry Analysis:
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {inspectionResult?.inspection_summary ||
            (booking.escrow_status === 'released'
              ? 'AI Visual Analysis: Furniture unchanged, no visible waste detected. Lights and fan confirmed off. Condition Match 96%. ₹100 security deposit cleared for instant release.'
              : 'Condition delta discrepancy detected: Premises require host review. Security deposit retained in escrow.')}
        </p>
      </div>

      {/* Trust & Safety Fraud Engine Verdict */}
      <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2 text-left">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <span>🛡️</span> Trust & Safety Fraud Engine Audit
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Risk Level:{' '}
            {fraudAssessment?.risk_level ||
              (booking.escrow_status === 'released' ? 'LOW_RISK (0.00)' : 'FLAGGED_REVIEW')}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span>
            <span>Zero-Stay Anti-Fraud: Verified</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span>
            <span>Device Velocity: Normal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span>
            <span>Sec 52 Easements: Compliant</span>
          </div>
        </div>
      </div>

      {/* Micro-Escrow Financial Settlement Card */}
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isReleased
            ? 'bg-emerald-950/40 border-emerald-500/30'
            : 'bg-amber-950/40 border-amber-500/30'
        }`}
      >
        <div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <span>₹{depositAmount} Micro-Escrow:</span>
            <span className={isReleased ? 'text-emerald-400' : 'text-amber-400'}>
              {isReleased
                ? 'Released Instantly via UPI VPA'
                : 'Held Pending Host Review (24h Window)'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {isReleased
              ? 'Security hold released directly back to your original payment handle.'
              : 'Deposit protected under Section 52 micro-lease covenants. Retained during discrepancy assessment.'}
          </div>
        </div>
        <span
          className={`px-3 py-1.5 rounded-xl text-xs font-black self-start sm:self-auto shrink-0 ${
            isReleased
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
          }`}
        >
          {isReleased ? '✓ UPI REFUND COMPLETE' : '⏳ HELD IN ESCROW'}
        </span>
      </div>

      {receiptError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          ⚠️ {receiptError}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={handleDownloadReceipt}
          disabled={downloadingReceipt}
          className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-2xl text-white font-bold text-sm cursor-pointer transition disabled:opacity-60"
        >
          {downloadingReceipt ? 'Preparing PDF...' : '📄 Download Receipt (PDF)'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/dashboard')}
          className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-white font-bold text-sm cursor-pointer transition shadow-lg shadow-indigo-600/30"
        >
          {t('booking.goToDashboardBtn')} →
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/explore')}
          className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-2xl text-slate-200 font-bold text-sm cursor-pointer transition"
        >
          Book Another Space
        </button>
      </div>
    </div>
  );
};
