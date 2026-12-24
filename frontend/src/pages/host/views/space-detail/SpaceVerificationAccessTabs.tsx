import React from 'react';
import { Space } from '../../../../types';
import { HostCard } from '../../components';

interface SpaceVerificationTabProps {
  space: Space;
  discomCaNumber: string;
  setDiscomCaNumber: (v: string) => void;
  discomConsumerName: string;
  setDiscomConsumerName: (v: string) => void;
  onNavigate: (path: string) => void;
}

export const SpaceVerificationTab: React.FC<SpaceVerificationTabProps> = ({
  space,
  discomCaNumber,
  setDiscomCaNumber,
  discomConsumerName,
  setDiscomConsumerName,
  onNavigate,
}) => {
  return (
    <HostCard
      title="Discom Utility & Address Verification"
      subtitle="Electricity connection verifies legitimate host ownership of the physical premises"
      icon="fa-solid fa-shield-halved"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Discom Consumer Account (CA) Number
            </label>
            <input
              type="text"
              value={discomCaNumber}
              onChange={(e) => setDiscomCaNumber(e.target.value)}
              placeholder="e.g. 100294819"
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none font-mono transition"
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
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                space.is_verified ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              <i className={space.is_verified ? 'fa-solid fa-shield-check' : 'fa-solid fa-clock'} />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                {space.is_verified ? 'Premises Verified by Discom' : 'Pending Verification Check'}
              </div>
              <div className="text-[11px] text-slate-400">
                {space.is_verified
                  ? 'CA bill name matches host Aadhaar identity.'
                  : 'Save the CA number above and click Verify in Space Verification.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/host/verification')}
            className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold border border-amber-500/30 transition"
          >
            Verification Hub →
          </button>
        </div>
      </div>
    </HostCard>
  );
};

interface SpaceAccessTabProps {
  accessType: string;
  setAccessType: (v: string) => void;
  geofenceRadius: number;
  setGeofenceRadius: (v: number) => void;
  keyboxCode: string;
  setKeyboxCode: (v: string) => void;
  roomQrToken: string;
  onRegenerateQrToken: () => void;
}

export const SpaceAccessTab: React.FC<SpaceAccessTabProps> = ({
  accessType,
  setAccessType,
  geofenceRadius,
  setGeofenceRadius,
  keyboxCode,
  setKeyboxCode,
  roomQrToken,
  onRegenerateQrToken,
}) => {
  return (
    <HostCard
      title="Physical Access Controls & 50m Perimeter"
      subtitle="Configure how renters enter physical doors and enforce automated 50-meter GPS proximity"
      icon="fa-solid fa-key"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Physical Access Mechanism</label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
            >
              <option value="room_qr">Room Dynamic QR Code (Scanned on Wall)</option>
              <option value="keybox">Physical Keybox / Lockbox PIN</option>
              <option value="smart_lock">Smart Door Lock (BLE / WiFi)</option>
              <option value="host_greeter">Host In-Person Greeting</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Geofence Radius (Meters)</label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={20}
                max={150}
                step={5}
                value={geofenceRadius}
                onChange={(e) => setGeofenceRadius(Number(e.target.value))}
                className="flex-1 accent-amber-500 cursor-pointer"
              />
              <span className="font-mono text-xs font-bold text-amber-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                {geofenceRadius}m
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">50m is the default zero-spoofing threshold.</span>
          </div>

          {accessType === 'keybox' && (
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-slate-300 block mb-1">Keybox Lock Code</label>
              <input
                type="text"
                value={keyboxCode}
                onChange={(e) => setKeyboxCode(e.target.value)}
                placeholder="e.g. 4819"
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none font-mono transition"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Revealed to seeker ONLY after GPS arrival verification within 50m.
              </span>
            </div>
          )}

          {accessType === 'room_qr' && (
            <div className="md:col-span-2 p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Dynamic Room QR Token</div>
                  <div className="text-[10px] text-slate-400">
                    Print this QR code to place on the space entrance door.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRegenerateQrToken}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition"
                >
                  Regenerate
                </button>
              </div>
              <div className="font-mono text-xs text-amber-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800 select-all">
                {roomQrToken}
              </div>
            </div>
          )}
        </div>
      </div>
    </HostCard>
  );
};
