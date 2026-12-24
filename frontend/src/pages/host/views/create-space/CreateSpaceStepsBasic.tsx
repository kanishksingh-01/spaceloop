import React from 'react';

export const PRESET_AMENITIES = [
  'High-Speed Wi-Fi',
  'Continuous Power Backup',
  'Ergonomic Desk & Chair',
  'Air Conditioning',
  'Private Restroom',
  'External Monitor / HDMI',
  'Whiteboard & Markers',
  'Coffee / Drinking Water',
  'Sound Isolation',
  'EV Charging Point',
];

interface CreateSpaceStepsBasicProps {
  currentStep: number;
  title: string;
  setTitle: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  sqft: number;
  setSqft: (v: number) => void;
  capacity: number;
  setCapacity: (v: number) => void;
  amenities: string[];
  customAmenity: string;
  setCustomAmenity: (v: string) => void;
  onToggleAmenity: (item: string) => void;
  onAddCustomAmenity: () => void;
  photos: string[];
  setPhotos: (urls: string[]) => void;
  uploadingPhoto: boolean;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  aiScanning: boolean;
  aiScanResult: any;
  onRunAiSpatialScan: () => void;
}

export const CreateSpaceStepsBasic: React.FC<CreateSpaceStepsBasicProps> = ({
  currentStep,
  title,
  setTitle,
  category,
  setCategory,
  description,
  setDescription,
  sqft,
  setSqft,
  capacity,
  setCapacity,
  amenities,
  customAmenity,
  setCustomAmenity,
  onToggleAmenity,
  onAddCustomAmenity,
  photos,
  setPhotos,
  uploadingPhoto,
  onPhotoUpload,
  aiScanning,
  aiScanResult,
  onRunAiSpatialScan,
}) => {
  if (currentStep === 1) {
    return (
      <div className="space-y-5">
        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">
            Listing Title <span className="text-amber-400">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Ergonomic Coding Pod & Ultra High-Speed Fiber"
            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">Space Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition"
          >
            <option value="Workspace">Workspace / Private Desk</option>
            <option value="Studio">Studio / Podcast Room</option>
            <option value="Storage">Micro-Storage / Luggage</option>
            <option value="Meeting">Meeting / Conference Room</option>
            <option value="Event">Event / Workshop Space</option>
            <option value="Creative">Creative / Maker Lab</option>
            <option value="Parking">Secure Parking / EV Charging</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">Detailed Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe lighting, noise level, ideal tasks, and access guidelines..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl p-3.5 text-xs text-white focus:outline-none leading-relaxed transition"
          />
        </div>
      </div>
    );
  }

  if (currentStep === 2) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Square Feet (Sq. Ft)</label>
            <input
              type="number"
              value={sqft}
              onChange={(e) => setSqft(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Maximum Occupants</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition"
            />
          </div>
        </div>
      </div>
    );
  }

  if (currentStep === 3) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PRESET_AMENITIES.map((item) => {
            const checked = amenities.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => onToggleAmenity(item)}
                className={`p-3 rounded-xl border text-left text-xs font-medium transition flex items-center justify-between ${
                  checked
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>{item}</span>
                <i className={`fa-solid ${checked ? 'fa-circle-check text-amber-400' : 'fa-circle text-slate-700'} text-xs`} />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="text"
            value={customAmenity}
            onChange={(e) => setCustomAmenity(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onAddCustomAmenity())}
            placeholder="Add other amenity (e.g. Ring light, 3D printer)..."
            className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
          />
          <button
            type="button"
            onClick={onAddCustomAmenity}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
          >
            Add
          </button>
        </div>
      </div>
    );
  }

  if (currentStep === 4) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">
              Upload clear photos of the space entrance, workspace, and seating.
            </p>
          </div>
          <button
            type="button"
            onClick={onRunAiSpatialScan}
            disabled={aiScanning}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-md"
          >
            <i className={`fa-solid ${aiScanning ? 'fa-spinner animate-spin' : 'fa-wand-magic-sparkles'} text-xs`} />
            <span>{aiScanning ? 'Scanning...' : 'AI Spatial Tagging'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photos.map((url, i) => (
            <div key={i} className="aspect-video rounded-xl overflow-hidden border border-slate-800 relative group">
              <img src={url} alt="Space" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-950/80 text-rose-400 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
              >
                ×
              </button>
            </div>
          ))}

          <label className="aspect-video rounded-xl border-2 border-dashed border-slate-800 hover:border-amber-500/50 flex flex-col items-center justify-center cursor-pointer transition bg-slate-950/50">
            <i className={`fa-solid ${uploadingPhoto ? 'fa-spinner animate-spin' : 'fa-cloud-arrow-up'} text-amber-400 text-lg mb-1`} />
            <span className="text-[11px] text-slate-400">{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
            <input type="file" accept="image/*" onChange={onPhotoUpload} className="hidden" />
          </label>
        </div>

        {aiScanResult && (
          <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30 space-y-2">
            <div className="text-xs font-bold text-indigo-300 flex items-center gap-2">
              <i className="fa-solid fa-check-double text-indigo-400" />
              <span>AI Computer Vision Analysis Verified</span>
            </div>
            <p className="text-[11px] text-slate-300">
              {aiScanResult.summary || 'Detected well-lit workstation with ergonomic desk setup, power outlets, and clean physical condition.'}
            </p>
          </div>
        )}
      </div>
    );
  }

  return null;
};
