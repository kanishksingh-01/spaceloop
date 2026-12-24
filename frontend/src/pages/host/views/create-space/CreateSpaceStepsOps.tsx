import React from 'react';

interface CreateSpaceStepsOpsProps {
  currentStep: number;
  address: string;
  setAddress: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  lat: string;
  setLat: (v: string) => void;
  lng: string;
  setLng: (v: string) => void;
  geofenceRadius: number;
  setGeofenceRadius: (v: number) => void;
  startTime: string;
  setStartTime: (v: string) => void;
  endTime: string;
  setEndTime: (v: string) => void;
  bufferMinutes: number;
  setBufferMinutes: (v: number) => void;
  hourlyRate: number;
  setHourlyRate: (v: number) => void;
  dailyRate: string | number;
  setDailyRate: (v: string | number) => void;
  estimatingYield: boolean;
  yieldEstimate: any;
  onEstimateYield: () => void;
  accessType: string;
  setAccessType: (v: string) => void;
  keyboxCode: string;
  setKeyboxCode: (v: string) => void;
  discomCaNumber: string;
  setDiscomCaNumber: (v: string) => void;
  discomConsumerName: string;
  setDiscomConsumerName: (v: string) => void;
}

export const CreateSpaceStepsOps: React.FC<CreateSpaceStepsOpsProps> = ({
  currentStep,
  address,
  setAddress,
  city,
  setCity,
  lat,
  setLat,
  lng,
  setLng,
  geofenceRadius,
  setGeofenceRadius,
  startTime,
  setStartTime,
  endTime,
  setEndTime,
  bufferMinutes,
  setBufferMinutes,
  hourlyRate,
  setHourlyRate,
  dailyRate,
  setDailyRate,
  estimatingYield,
  yieldEstimate,
  onEstimateYield,
  accessType,
  setAccessType,
  keyboxCode,
  setKeyboxCode,
  discomCaNumber,
  setDiscomCaNumber,
  discomConsumerName,
  setDiscomConsumerName,
}) => {
  if (currentStep === 5) {
    return (
      <div className="space-y-5">
        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Street Address <span className="text-amber-400">*</span>
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 42 Indiranagar 100 Feet Road"
            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Latitude</label>
            <input
              type="text"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono transition"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Longitude</label>
            <input
              type="text"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono transition"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Zero-Spoofing Geofence Radius: <span className="text-amber-400 font-mono">{geofenceRadius} meters</span>
          </label>
          <input
            type="range"
            min={20}
            max={150}
            step={5}
            value={geofenceRadius}
            onChange={(e) => setGeofenceRadius(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
          <span className="text-[10px] text-slate-500 block mt-1">
            Arrival is mathematically confirmed via Haversine calculation within {geofenceRadius}m of this coordinate.
          </span>
        </div>
      </div>
    );
  }

  if (currentStep === 6) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Daily Opening Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Daily Closing Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Buffer Between Sessions</label>
            <select
              value={bufferMinutes}
              onChange={(e) => setBufferMinutes(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            >
              <option value={15}>15 Minutes (Standard)</option>
              <option value={30}>30 Minutes (Cleaning)</option>
              <option value={60}>60 Minutes (Sanitization)</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  if (currentStep === 7) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">
              95% net payout released automatically to host UPI upon session checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={onEstimateYield}
            disabled={estimatingYield}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 font-semibold text-xs border border-slate-700 transition"
          >
            {estimatingYield ? 'Calculating...' : 'Run Yield Estimate'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Hourly Rate (₹)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">₹</span>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Daily Cap Rate (₹ optional)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">₹</span>
              <input
                type="number"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                placeholder="e.g. 400"
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none transition"
              />
            </div>
          </div>
        </div>

        {yieldEstimate && (
          <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between">
            <span>
              Estimated Monthly Earnings:{' '}
              <strong className="font-mono">
                ₹{yieldEstimate.estimated_monthly_earnings?.toLocaleString('en-IN') || '12,500'}
              </strong>
            </span>
            <span className="text-slate-400 font-mono">Suggested: ₹{yieldEstimate.suggested_hourly_rate}/hr</span>
          </div>
        )}
      </div>
    );
  }

  if (currentStep === 8) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Access Method</label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            >
              <option value="room_qr">Room Dynamic QR Code (Scanned on Door)</option>
              <option value="keybox">Keybox PIN Code</option>
              <option value="smart_lock">Smart Door Lock (BLE / WiFi)</option>
              <option value="host_greeter">Host In-Person Greeting</option>
            </select>
          </div>

          {accessType === 'keybox' && (
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Keybox PIN Code</label>
              <input
                type="text"
                value={keyboxCode}
                onChange={(e) => setKeyboxCode(e.target.value)}
                placeholder="e.g. 4920"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono transition"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Discom CA Number (Electricity Bill)
            </label>
            <input
              type="text"
              value={discomCaNumber}
              onChange={(e) => setDiscomCaNumber(e.target.value)}
              placeholder="e.g. 100293847"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono transition"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Consumer Name on Utility Bill
            </label>
            <input
              type="text"
              value={discomConsumerName}
              onChange={(e) => setDiscomConsumerName(e.target.value)}
              placeholder="e.g. Rajesh Sharma"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white transition"
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
};
