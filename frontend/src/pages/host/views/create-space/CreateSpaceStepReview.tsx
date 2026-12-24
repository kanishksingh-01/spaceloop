import React from 'react';

interface CreateSpaceStepReviewProps {
  title: string;
  category: string;
  sqft: number;
  capacity: number;
  address: string;
  city: string;
  hourlyRate: number;
  geofenceRadius: number;
  accessType: string;
  termsAccepted: boolean;
  setTermsAccepted: (v: boolean) => void;
}

export const CreateSpaceStepReview: React.FC<CreateSpaceStepReviewProps> = ({
  title,
  category,
  sqft,
  capacity,
  address,
  city,
  hourlyRate,
  geofenceRadius,
  accessType,
  termsAccepted,
  setTermsAccepted,
}) => {
  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-slate-400">Space Title:</span>
          <span className="font-bold text-white">{title || 'Untitled Space'}</span>
        </div>
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-slate-400">Category & Size:</span>
          <span className="font-medium text-slate-200">
            {category} • {sqft} sqft • Max {capacity} occupants
          </span>
        </div>
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-slate-400">Physical Address:</span>
          <span className="font-medium text-slate-200">
            {address}, {city}
          </span>
        </div>
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-slate-400">Hourly Pricing:</span>
          <span className="font-bold text-emerald-400 font-mono">₹{hourlyRate}/hr</span>
        </div>
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-slate-400">Zero-Spoofing Perimeter:</span>
          <span className="font-mono text-amber-400">{geofenceRadius}m Haversine Radius</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Access Mechanism:</span>
          <span className="font-mono text-slate-200">{accessType}</span>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2.5">
        <i className="fa-solid fa-circle-check text-amber-400 mt-0.5" />
        <span>
          By publishing, your space will appear in search results. Renters will submit automated ₹100 micro-escrow deposits on booking, released upon checkout condition match.
        </span>
      </div>

      <div
        className={`p-4 rounded-xl border transition ${
          termsAccepted ? 'bg-slate-900/90 border-amber-500/40' : 'bg-slate-950/80 border-slate-800'
        }`}
      >
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            id="create_space_terms_checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-slate-700 text-amber-500 focus:ring-amber-400 bg-slate-900 cursor-pointer"
          />
          <span className="text-xs text-slate-300 leading-relaxed">
            I agree to the <strong className="text-amber-400 font-semibold">SpaceLoop Host Terms &amp; Conditions</strong>, including Section 52 Indian Easements Act micro-lease compliance, premises electrical safety standards, and automated ₹100 refundable escrow resolution.
          </span>
        </label>
        {!termsAccepted && (
          <p className="text-[11px] text-amber-400/90 pl-7 mt-1.5 flex items-center gap-1.5">
            <i className="fa-solid fa-circle-exclamation text-[10px]" />
            <span>Mandatory: You must accept these terms before publishing your listing.</span>
          </p>
        )}
      </div>
    </div>
  );
};
