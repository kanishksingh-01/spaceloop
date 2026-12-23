import React from 'react';
import { Space } from '../../../types';

interface HostEditSpaceModalProps {
  editingSpace: Space;
  editTitle: string;
  setEditTitle: (v: string) => void;
  editCategory: string;
  setEditCategory: (v: string) => void;
  editHourlyRate: string;
  setEditHourlyRate: (v: string) => void;
  editDailyRate: string;
  setEditDailyRate: (v: string) => void;
  editLocation: string;
  setEditLocation: (v: string) => void;
  editAddress: string;
  setEditAddress: (v: string) => void;
  editDescription: string;
  setEditDescription: (v: string) => void;
  editAmenities: string;
  setEditAmenities: (v: string) => void;
  editIsActive: boolean;
  setEditIsActive: (v: boolean) => void;
  savingEdit: boolean;
  editError: string | null;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const HostEditSpaceModal: React.FC<HostEditSpaceModalProps> = ({
  editingSpace,
  editTitle,
  setEditTitle,
  editCategory,
  setEditCategory,
  editHourlyRate,
  setEditHourlyRate,
  editDailyRate,
  setEditDailyRate,
  editLocation,
  setEditLocation,
  editAddress,
  setEditAddress,
  editDescription,
  setEditDescription,
  editAmenities,
  setEditAmenities,
  editIsActive,
  setEditIsActive,
  savingEdit,
  editError,
  onSave,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-indigo-500/30 text-white w-full max-w-xl rounded-3xl overflow-hidden my-6 transition-all shadow-2xl">
        <div className="p-6 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 flex items-center justify-between">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Host Management
            </span>
            <h3 className="text-lg font-bold text-white mt-1">Edit Listing: {editingSpace.title}</h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {editError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-medium">
              {editError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Listing Title</label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Category</label>
              <input
                type="text"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
                placeholder="Workspace / Study Pod / Studio"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Hourly Rate (₹)</label>
              <input
                type="number"
                value={editHourlyRate}
                onChange={(e) => setEditHourlyRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Locality / Neighborhood</label>
              <input
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Daily Rate (₹, optional)</label>
              <input
                type="number"
                value={editDailyRate}
                onChange={(e) => setEditDailyRate(e.target.value)}
                placeholder="e.g. 450"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Full Address</label>
            <input
              type="text"
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Amenities (comma-separated)</label>
            <input
              type="text"
              value={editAmenities}
              onChange={(e) => setEditAmenities(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
              placeholder="WiFi, Power Outlets, AC, Ergonomic Chair"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Description</label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
            <input
              type="checkbox"
              id="edit_is_active"
              checked={editIsActive}
              onChange={(e) => setEditIsActive(e.target.checked)}
              className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-400"
            />
            <label htmlFor="edit_is_active" className="text-xs text-slate-300 cursor-pointer">
              Listing is active and searchable in the marketplace
            </label>
          </div>

          <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
            >
              {savingEdit ? 'Saving...' : 'Save Space Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
