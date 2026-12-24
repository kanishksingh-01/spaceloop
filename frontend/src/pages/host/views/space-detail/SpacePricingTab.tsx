import React from 'react';
import { HostCard } from '../../components';

interface SpacePricingTabProps {
  hourlyRate: number | string;
  setHourlyRate: (v: number | string) => void;
  dailyRate: number | string;
  setDailyRate: (v: number | string) => void;
  location: string;
  calculatorEstimate: any;
  estimatingPrice: boolean;
  onCalculateAiPricing: () => void;
}

export const SpacePricingTab: React.FC<SpacePricingTabProps> = ({
  hourlyRate,
  setHourlyRate,
  dailyRate,
  setDailyRate,
  location,
  calculatorEstimate,
  estimatingPrice,
  onCalculateAiPricing,
}) => {
  return (
    <div className="space-y-6">
      <HostCard
        title="Hourly & Micro-Lease Rates"
        subtitle="All rentals calculate rental subtotal + 5% platform fee + ₹100 UPI escrow deposit"
        icon="fa-solid fa-indian-rupee-sign"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Hourly Base Rate (₹)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">₹</span>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl pl-7 pr-3 py-2 text-xs text-white focus:outline-none transition"
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Min ₹20/hr • Recommended ₹50 - ₹200/hr</span>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Daily Cap Rate (₹ optional)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">₹</span>
              <input
                type="number"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                placeholder="e.g. 450"
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl pl-7 pr-3 py-2 text-xs text-white focus:outline-none transition"
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Full 8+ hour day maximum discount cap</span>
          </div>
        </div>
      </HostCard>

      <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-indigo-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs">
              <i className="fa-solid fa-calculator" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">AI Neighborhood Pricing Engine</h4>
          </div>
          <button
            type="button"
            onClick={onCalculateAiPricing}
            disabled={estimatingPrice}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
          >
            {estimatingPrice ? 'Calculating...' : 'Run Yield Estimate'}
          </button>
        </div>

        {calculatorEstimate ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-slate-950/70 border border-indigo-500/20 text-center">
              <div className="text-[10px] text-slate-400 font-mono">Suggested Rate</div>
              <div className="text-base font-black text-amber-400 font-mono">
                ₹{calculatorEstimate.suggested_hourly_rate || 75}/hr
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/70 border border-indigo-500/20 text-center">
              <div className="text-[10px] text-slate-400 font-mono">Estimated Monthly</div>
              <div className="text-base font-black text-emerald-400 font-mono">
                ₹{calculatorEstimate.estimated_monthly_earnings?.toLocaleString('en-IN') || '14,500'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/70 border border-indigo-500/20 text-center">
              <div className="text-[10px] text-slate-400 font-mono">Est. Occupancy</div>
              <div className="text-base font-black text-sky-400 font-mono">
                {calculatorEstimate.estimated_occupancy_rate || 65}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/70 border border-indigo-500/20 text-center">
              <div className="text-[10px] text-slate-400 font-mono">Demand Index</div>
              <div className="text-base font-black text-indigo-300">High (Urban)</div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Run the neighborhood yield estimate to analyze real micro-space pricing across {location || 'your area'}.
          </p>
        )}
      </div>
    </div>
  );
};
