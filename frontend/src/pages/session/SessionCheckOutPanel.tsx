import React from 'react';
import { DEFAULT_DEMO_ROOM_PHOTO } from './types';

interface SessionCheckOutPanelProps {
  exitPhoto: string;
  setExitPhoto: (url: string) => void;
  exitFileInputRef: React.RefObject<HTMLInputElement>;
  handleExitPhotoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  appliancesOff: boolean;
  setAppliancesOff: (v: boolean) => void;
  wasteCleared: boolean;
  setWasteCleared: (v: boolean) => void;
  furnitureIntact: boolean;
  setFurnitureIntact: (v: boolean) => void;
  simulateDamaged: boolean;
  setSimulateDamaged: (v: boolean) => void;
  handleCheckOut: () => void;
  actionLoading: boolean;
  t: (key: string) => string;
}

export const SessionCheckOutPanel: React.FC<SessionCheckOutPanelProps> = ({
  exitPhoto,
  setExitPhoto,
  exitFileInputRef,
  handleExitPhotoSelect,
  appliancesOff,
  setAppliancesOff,
  wasteCleared,
  setWasteCleared,
  furnitureIntact,
  setFurnitureIntact,
  simulateDamaged,
  setSimulateDamaged,
  handleCheckOut,
  actionLoading,
  t,
}) => {
  return (
    <div className="bg-slate-900/90 border border-indigo-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl mb-12">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto text-xl">
            🏁
          </div>
          <h3 className="text-2xl font-black text-white">Departure Inspection & Check-Out</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Capture departure photo and confirm electrical power-off. Our Computer Vision Condition Delta and Trust & Safety fraud engines verify the room to release your ₹100 UPI micro-escrow instantly.
          </p>
        </div>

        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 text-left">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">📸</span>
              <h4 className="text-xs sm:text-sm font-bold text-white">Departure Exit Photo</h4>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
              Required for Escrow Refund
            </span>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Capture a clear photo showing the clean desk and powered-off electrical appliances (fans and lights).
          </p>

          {exitPhoto ? (
            <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-500/50 bg-slate-900 group">
              <img
                src={exitPhoto}
                alt="Departure Photo Preview"
                className="w-full h-44 sm:h-52 object-cover rounded-xl"
              />
              <div className="absolute top-3 left-3 px-3 py-1 bg-indigo-950/90 border border-indigo-500/40 rounded-full text-indigo-300 text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                <span>✓ Departure Photo Selected</span>
              </div>
              <div className="absolute bottom-3 right-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => exitFileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 shadow-lg backdrop-blur-md transition cursor-pointer"
                >
                  🔄 Retake / Change
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => exitFileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-indigo-500/60 rounded-2xl p-5 text-center cursor-pointer transition bg-slate-900/40 hover:bg-slate-900/80 group"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto text-xl mb-2 group-hover:scale-105 transition">
                📷
              </div>
              <div className="text-xs font-bold text-slate-200">Tap to Snap or Upload Departure Photo</div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Capture workspace showing zero trash and lights/fan switched off
              </div>
            </div>
          )}

          <input
            type="file"
            ref={exitFileInputRef}
            accept="image/*"
            capture="environment"
            onChange={handleExitPhotoSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[10px] text-slate-500">Quick options:</span>
            <button
              type="button"
              onClick={() => {
                setExitPhoto(DEFAULT_DEMO_ROOM_PHOTO);
                setSimulateDamaged(false);
              }}
              className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-[10px] font-semibold text-emerald-300 transition cursor-pointer"
            >
              ✨ Clean Departure (Refund ₹100)
            </button>
            <button
              type="button"
              onClick={() => {
                setExitPhoto(
                  'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80'
                );
                setSimulateDamaged(true);
              }}
              className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg text-[10px] font-semibold text-rose-300 transition cursor-pointer"
            >
              ⚠️ Damaged Room (Judge Demo - Test Dispute)
            </button>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 text-left">
          <div className="text-xs font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
            <span>⚡</span> Departure Verification Checklist
          </div>
          <label className="flex items-center gap-3 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={appliancesOff}
              onChange={(e) => setAppliancesOff(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-slate-700 focus:ring-indigo-500"
            />
            <span>Fans and lights confirmed switched OFF</span>
          </label>
          <label className="flex items-center gap-3 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={wasteCleared}
              onChange={(e) => setWasteCleared(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-slate-700 focus:ring-indigo-500"
            />
            <span>Zero debris or trash left behind</span>
          </label>
          <label className="flex items-center gap-3 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={furnitureIntact}
              onChange={(e) => setFurnitureIntact(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-slate-700 focus:ring-indigo-500"
            />
            <span>Furniture and seating in initial orientation</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleCheckOut}
          disabled={actionLoading}
          className="w-full py-4.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 rounded-2xl text-white font-black text-base shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-3 cursor-pointer transition transform hover:-translate-y-0.5"
        >
          <span>🏁</span>
          <span>
            {actionLoading
              ? 'Running AI Condition Delta & Fraud Verification...'
              : simulateDamaged
              ? 'Run AI Inspection (Simulating Damage Dispute)'
              : `${t('session.completeCheckoutBtn')} & ${t('session.escrowRefundTriggered')}`}
          </span>
        </button>
      </div>
    </div>
  );
};
