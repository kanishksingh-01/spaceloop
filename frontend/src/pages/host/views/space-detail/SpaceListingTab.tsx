import React from 'react';
import { HostCard } from '../../components';

interface SpaceListingTabProps {
  title: string;
  setTitle: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  sqft: number | string;
  setSqft: (v: number | string) => void;
  capacity: number | string;
  setCapacity: (v: number | string) => void;
  amenities: string[];
  newAmenityInput: string;
  setNewAmenityInput: (v: string) => void;
  onAddAmenity: () => void;
  onRemoveAmenity: (name: string) => void;
  optimizingAi: boolean;
  aiSuggestions: string | null;
  onAiOptimize: () => void;
}

export const SpaceListingTab: React.FC<SpaceListingTabProps> = ({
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
  newAmenityInput,
  setNewAmenityInput,
  onAddAmenity,
  onRemoveAmenity,
  optimizingAi,
  aiSuggestions,
  onAiOptimize,
}) => {
  return (
    <HostCard
      title="Listing Metadata"
      subtitle="Specify details seekers see during search and discovery"
      icon="fa-solid fa-pen-to-square"
      action={
        <button
          type="button"
          onClick={onAiOptimize}
          disabled={optimizingAi}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5"
        >
          <i className={`fa-solid ${optimizingAi ? 'fa-spinner animate-spin' : 'fa-wand-magic-sparkles'} text-xs`} />
          <span>{optimizingAi ? 'Optimizing...' : 'AI Enhance Copy'}</span>
        </button>
      }
    >
      <div className="space-y-5">
        {aiSuggestions && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
            ✨ {aiSuggestions}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Space Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
              placeholder="e.g. Quiet High-Speed Tech Pod"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
            >
              <option value="Workspace">Workspace / Desk</option>
              <option value="Studio">Studio / Production</option>
              <option value="Storage">Micro-Storage</option>
              <option value="Meeting">Meeting Room</option>
              <option value="Event">Event Space</option>
              <option value="Creative">Creative / Maker</option>
              <option value="Parking">EV / Secure Parking</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 block mb-1">Detailed Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl p-3.5 text-xs text-white focus:outline-none leading-relaxed transition"
              placeholder="Describe your space, atmosphere, best uses, and quiet hours..."
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Area (Square Feet)</label>
            <input
              type="number"
              value={sqft}
              onChange={(e) => setSqft(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Max Occupancy</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Amenities & Equipment</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {amenities.map((a) => (
                <span
                  key={a}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs border border-slate-700 flex items-center gap-1.5"
                >
                  <span>{a}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveAmenity(a)}
                    className="text-slate-500 hover:text-rose-400 text-xs"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newAmenityInput}
                onChange={(e) => setNewAmenityInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onAddAmenity())}
                placeholder="Add amenity (e.g. 500Mbps Fiber, Ergonomic Chair, 4K Monitor)..."
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition"
              />
              <button
                type="button"
                onClick={onAddAmenity}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </div>
    </HostCard>
  );
};
