import React from 'react';
import { TimerState } from './types';

interface SessionTimerGridProps {
  timer: TimerState;
  timeWindow: {
    startFormatted: string;
    durationFormatted: string;
    fullWindow: string;
  };
}

export const SessionTimerGrid: React.FC<SessionTimerGridProps> = ({ timer, timeWindow }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Live Session Timer Card */}
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  timer.phase === 'active'
                    ? 'bg-emerald-400 animate-pulse'
                    : timer.phase === 'upcoming'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-500'
                }`}
              />
              <span className="text-xs font-black tracking-wider uppercase text-slate-300">Live Session Status</span>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${timer.badgeColor}`}>
              {timer.badgeLabel}
            </span>
          </div>

          <div className="my-3">
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">
              {timer.phase === 'upcoming'
                ? 'Time Until Access Starts'
                : timer.phase === 'expired'
                ? 'Session Window Concluded'
                : 'Time Remaining in Slot'}
            </div>
            <div className="text-3xl sm:text-4xl font-mono font-black text-emerald-400 tracking-wider">
              {timer.displayText}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
          <span>⏱️ Precision countdown</span>
          <span className="text-indigo-400 font-semibold">Vacate on time for instant refund</span>
        </div>
      </div>

      {/* Access Window Card */}
      <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span>📅</span>
              <span className="text-xs font-black tracking-wider uppercase text-slate-300">Access Window</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
              {timeWindow.durationFormatted}
            </span>
          </div>

          <div className="my-3 space-y-1">
            <div className="text-sm font-bold text-slate-200">{timeWindow.startFormatted}</div>
            <div className="text-xl sm:text-2xl font-black text-white font-mono">
              {timeWindow.fullWindow.includes('→') ? timeWindow.fullWindow.split('(')[0] : timeWindow.fullWindow}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
          <span>⚖️ Section 52 Easements Act</span>
          <span className="text-emerald-400 font-semibold">Revocable License Active</span>
        </div>
      </div>
    </div>
  );
};
