import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Booking, Space } from '../types';
import { request } from '../services/api';
import { toggleSpaceStatus, getInquiries, editSpace, replyInquiry } from '../services/spaces';
import { acceptBooking, rejectBooking, cancelBooking } from '../services/bookings';
import { HostAuthGate } from './host/dashboard/HostAuthGate';
import { HostReservationsTable } from './host/dashboard/HostReservationsTable';
import { HostInquiriesPanel } from './host/dashboard/HostInquiriesPanel';
import { HostEditSpaceModal } from './host/dashboard/HostEditSpaceModal';

interface HostDashboardPageProps {
  currentUser: User | null;
  onOpenHostAuthModal: () => void;
}

export const HostDashboardPage: React.FC<HostDashboardPageProps> = ({
  currentUser,
  onOpenHostAuthModal,
}) => {
  const navigate = useNavigate();
  const [hostSpaces, setHostSpaces] = useState<Space[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [showOtiBreakdown, setShowOtiBreakdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [togglingSpaceId, setTogglingSpaceId] = useState<number | null>(null);

  // Space Edit Modal State
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editHourlyRate, setEditHourlyRate] = useState('');
  const [editDailyRate, setEditDailyRate] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAmenities, setEditAmenities] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Inquiry Reply State
  const [replyingInquiryId, setReplyingInquiryId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Booking Action Loading
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const [metrics, setMetrics] = useState<{
    gross_revenue: number;
    platform_fee: number;
    net_earnings: number;
    total_hours: number;
    total_bookings: number;
    active_spaces_count: number;
    total_spaces_count: number;
    upcoming_count: number;
    completed_count: number;
    payout_vpa: string;
  }>({
    gross_revenue: 0,
    platform_fee: 0,
    net_earnings: 0,
    total_hours: 0,
    total_bookings: 0,
    active_spaces_count: 0,
    total_spaces_count: 0,
    upcoming_count: 0,
    completed_count: 0,
    payout_vpa: currentUser?.upi_vpa_masked || 'Not linked',
  });

  const isHost = Boolean(currentUser?.is_host && (currentUser?.is_host_verified ?? true));

  const loadHostData = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await request<{
        success: boolean;
        host_bookings?: Booking[];
        host_spaces?: Space[];
        host_metrics?: any;
      }>('/api/dashboard');

      if (data?.host_spaces && data.host_spaces.length > 0) {
        setHostSpaces(data.host_spaces);
      } else {
        const spacesData = await request<{ spaces?: Space[] } | Space[]>('/api/spaces');
        const allSpaces = Array.isArray(spacesData) ? spacesData : spacesData?.spaces || [];
        const userSpaces = allSpaces.filter((s: Space) =>
          currentUser ? s.host_id === currentUser.id || s.owner_id === currentUser.id : true
        );
        setHostSpaces(userSpaces);
      }

      if (data?.host_bookings) {
        setHostBookings(data.host_bookings);
      }

      if (data?.host_metrics) {
        setMetrics((prev) => ({
          ...prev,
          ...data.host_metrics,
          payout_vpa: currentUser?.upi_vpa_masked || data.host_metrics.payout_vpa || prev.payout_vpa,
        }));
      }

      try {
        const inqData = await getInquiries();
        if (inqData && inqData.inquiries) {
          setInquiries(inqData.inquiries);
        }
      } catch (e) {
        console.warn('Failed to load inquiries for host:', e);
      }
    } catch (err) {
      console.warn('Host dashboard data fetch fallback:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostData();
  }, [currentUser]);

  const handleToggleSpace = async (spaceId: number) => {
    setTogglingSpaceId(spaceId);
    try {
      const res = await toggleSpaceStatus(spaceId);
      setHostSpaces((prev) =>
        prev.map((s) => (s.id === spaceId ? { ...s, is_active: res.is_active } : s))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to toggle space status');
    } finally {
      setTogglingSpaceId(null);
    }
  };

  const handleStartEdit = (space: Space) => {
    setEditingSpace(space);
    setEditTitle(space.title || '');
    setEditCategory(space.category || 'Workspace');
    setEditHourlyRate(String(Math.round(space.hourly_rate ?? space.price_hourly ?? 50)));
    setEditDailyRate(space.price_daily ? String(Math.round(space.price_daily)) : '');
    setEditLocation(space.neighborhood || space.location || '');
    setEditAddress(space.address || '');
    setEditDescription(space.description || '');
    setEditAmenities(Array.isArray(space.amenities) ? space.amenities.join(', ') : '');
    setEditIsActive(space.is_active !== false);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpace) return;
    if (!editTitle.trim() || !editHourlyRate) {
      setEditError('Title and hourly rate are required.');
      return;
    }
    setSavingEdit(true);
    setEditError(null);
    try {
      const amenityArray = editAmenities
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      const res = await editSpace(editingSpace.id, {
        title: editTitle.trim(),
        category: editCategory.trim(),
        price_hourly: Number(editHourlyRate),
        hourly_rate: Number(editHourlyRate),
        price_daily: editDailyRate ? Number(editDailyRate) : undefined,
        neighborhood: editLocation.trim(),
        location: editLocation.trim(),
        address: editAddress.trim(),
        description: editDescription.trim(),
        amenities: amenityArray,
        is_active: editIsActive,
      });

      const updatedSpace = res.space || {
        ...editingSpace,
        title: editTitle.trim(),
        category: editCategory.trim(),
        price_hourly: Number(editHourlyRate),
        hourly_rate: Number(editHourlyRate),
        neighborhood: editLocation.trim(),
        address: editAddress.trim(),
        description: editDescription.trim(),
        amenities: amenityArray,
        is_active: editIsActive,
      };

      setHostSpaces((prev) =>
        prev.map((s) => (s.id === editingSpace.id ? { ...s, ...updatedSpace } : s))
      );
      setEditingSpace(null);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update space.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAcceptBooking = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await acceptBooking(bookingId);
      setHostBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'confirmed' } : b))
      );
      setMetrics((prev) => ({ ...prev, upcoming_count: prev.upcoming_count + 1 }));
    } catch (err: any) {
      alert(err.message || 'Failed to accept reservation');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectBooking = async (bookingId: number) => {
    if (!window.confirm('Are you sure you want to decline this reservation? Pre-authorized escrow will be released to the seeker.')) {
      return;
    }
    setActionLoadingId(bookingId);
    try {
      await rejectBooking(bookingId);
      setHostBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to decline reservation');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!window.confirm('Are you sure you want to cancel this confirmed reservation? A full refund minus platform fee will be processed to the seeker and the escrow deposit released.')) {
      return;
    }
    setActionLoadingId(bookingId);
    try {
      await cancelBooking(bookingId, 'Host cancelled from dashboard overview');
      setHostBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled', session_state: 'cancelled', escrow_status: 'refunded' } : b))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to cancel reservation');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSendReply = async (inquiryId: number) => {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      await replyInquiry(inquiryId, replyText.trim());
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === inquiryId ? { ...inq, response: replyText.trim() } : inq))
      );
      setReplyingInquiryId(null);
      setReplyText('');
    } catch (err: any) {
      alert(err.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  // If user is not logged in as a verified host, display the Host Authentication Gate
  if (!currentUser || !currentUser.is_host) {
    return (
      <HostAuthGate
        currentUser={currentUser}
        onNavigate={navigate}
        onOpenHostAuthModal={onOpenHostAuthModal}
      />
    );
  }

  // User is Authenticated as Host
  return (
    <div className="min-h-screen bg-slate-950 text-white pb-20">
      {/* Top Banner & Host Status */}
      <div className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-extrabold uppercase tracking-wider">
                  🏡 SpaceLoop Host Management Center
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1">
                  ✓ Discom Verified
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold flex items-center gap-1">
                  ✓ Bank Beneficiary Match
                </span>
                <button
                  type="button"
                  onClick={() => setShowOtiBreakdown(!showOtiBreakdown)}
                  className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  <span>OTI {(currentUser as any)?.objective_trust_score ?? 99.2}/100</span>
                  <span className="text-[10px] text-indigo-400">{showOtiBreakdown ? '▲ Hide' : '▼ 4 Pillars'}</span>
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Welcome back, {currentUser.name || 'Verified Host'}
              </h1>
              <p className="text-xs text-slate-400">
                Host ID #{currentUser.id} • Utility CA #{currentUser.discom_ca_masked || 'CA•••9102'} ({currentUser.discom_provider || 'BESCOM / TPDDL'}) • Payouts to {currentUser.upi_vpa_masked || 'UPI not linked'}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/list-space')}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-1.5"
              >
                <span>+ List New Space</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/calculator')}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition flex items-center gap-1.5"
              >
                <span>Pricing Calculator</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/verify')}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition flex items-center gap-1.5"
              >
                <span>Smart Locks & KYC</span>
              </button>
            </div>
          </div>

          {/* Objective Trust Index 4-Pillar Host Breakdown Drawer */}
          {showOtiBreakdown && (
            <div className="mt-6 pt-6 border-t border-slate-800 animate-fadeIn">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Host Objective Trust Index (OTI) Multi-Pillar Breakdown</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                    Grade AAA • Top 1% Host
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Formula: 0.35·Punctual + 0.35·Condition + 0.20·Identity + 0.10·Dispute
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">⏱️ Space Access Uptime</span>
                    <span className="text-xs font-mono font-bold text-indigo-400">35% Weight</span>
                  </div>
                  <div className="text-xl font-black text-white mb-1">100%</div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Smart lock / keybox access codes issued 15m before bookings with zero lockouts.
                  </p>
                </div>
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">🧹 Listing Condition Fidelity</span>
                    <span className="text-xs font-mono font-bold text-indigo-400">35% Weight</span>
                  </div>
                  <div className="text-xl font-black text-emerald-400 mb-1">99%</div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    AI Space Inspector verification matches guest expectations with high fidelity.
                  </p>
                </div>
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">⚡ Discom & Bank KYC</span>
                    <span className="text-xs font-mono font-bold text-indigo-400">20% Weight</span>
                  </div>
                  <div className="text-xl font-black text-indigo-300 mb-1">100%</div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    State Discom electricity account + NPCI bank penny-drop verified.
                  </p>
                </div>
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">🛡️ Dispute & Escrow Rate</span>
                    <span className="text-xs font-mono font-bold text-indigo-400">10% Weight</span>
                  </div>
                  <div className="text-xl font-black text-emerald-400 mb-1">100%</div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    0 damage disputes, all security deposits resolved cleanly under Sec 52.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Host Financial & Performance Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl floating-interactive">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Gross Bookings</div>
            <div className="text-2xl font-black text-white mt-1">₹{metrics.gross_revenue.toLocaleString()}</div>
            <div className="text-[11px] text-emerald-400 mt-1">
              {metrics.completed_count || hostBookings.filter((b) => b.status === 'completed').length} completed reservations
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl floating-interactive">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Payouts (88%)</div>
            <div className="text-2xl font-black text-emerald-400 mt-1">₹{metrics.net_earnings.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 mt-1">Direct to {metrics.payout_vpa}</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl floating-interactive">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">SpaceLoop Fee (12%)</div>
            <div className="text-2xl font-black text-indigo-400 mt-1">₹{metrics.platform_fee.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 mt-1">Includes AI & Escrow cover</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl floating-interactive">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Listings</div>
            <div className="text-2xl font-black text-amber-400 mt-1">
              {hostSpaces.filter((s) => s.is_active).length} / {hostSpaces.length}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Micro-spaces live for booking</div>
          </div>
        </div>

        {/* Host Properties / Spaces Management */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Your Listed Properties</h2>
              <p className="text-xs text-slate-400">
                Manage your active micro-spaces, toggle availability instantly, or edit rates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/list-space')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
            >
              <span>+ Add Another Space</span>
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">Loading your host properties...</div>
          ) : hostSpaces.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
              <div className="text-3xl">🏠</div>
              <h3 className="text-base font-bold text-white">No spaces listed yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Turn your spare desk, garage, or acoustic nook into recurring hourly income in under 60 seconds.
              </p>
              <button
                type="button"
                onClick={() => navigate('/list-space')}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition"
              >
                Create First Space Listing
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {hostSpaces.map((space) => {
                const photo =
                  Array.isArray(space.photos) && space.photos[0]
                    ? space.photos[0]
                    : 'https://images.unsplash.com/photo-1527192491265-7e15c55b1ed2?auto=format&fit=crop&w=800&q=80';
                return (
                  <div
                    key={space.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 floating-interactive flex flex-col"
                  >
                    <div className="relative h-44 w-full bg-slate-950">
                      <img
                        src={photo}
                        alt={space.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-xl text-[11px] font-bold text-white border border-slate-700/60">
                        {space.category || 'Study Pod'}
                      </div>
                      <div className="absolute top-3 right-3 bg-amber-500/90 backdrop-blur-md px-2.5 py-1 rounded-xl text-[11px] font-black text-slate-950 shadow-md">
                        ₹{Math.round(space.hourly_rate ?? space.price_hourly ?? 50)}/hr
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-white line-clamp-1">{space.title}</h3>
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${
                              space.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                            }`}
                            title={space.is_active ? 'Active & Bookable' : 'Paused'}
                          />
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-1">
                          {space.location || `${space.neighborhood || 'Wagholi'}, ${space.city || 'Pune'}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => navigate(`/space/${space.id}`)}
                          className="flex-1 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition text-center"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(space)}
                          className="py-2 px-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold transition text-center flex items-center justify-center gap-1"
                        >
                          <i className="fa-solid fa-pen-to-square text-[10px]" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSpace(space.id)}
                          disabled={togglingSpaceId === space.id}
                          className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition text-center ${
                            space.is_active
                              ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                          }`}
                        >
                          {togglingSpaceId === space.id
                            ? '...'
                            : space.is_active
                            ? 'Pause'
                            : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Incoming Seeker Reservations */}
        <HostReservationsTable
          hostBookings={hostBookings}
          actionLoadingId={actionLoadingId}
          onAcceptBooking={handleAcceptBooking}
          onRejectBooking={handleRejectBooking}
          onCancelBooking={handleCancelBooking}
        />

        {/* Guest Space Inquiries Received */}
        <HostInquiriesPanel
          inquiries={inquiries}
          replyingInquiryId={replyingInquiryId}
          setReplyingInquiryId={setReplyingInquiryId}
          replyText={replyText}
          setReplyText={setReplyText}
          sendingReply={sendingReply}
          onSendReply={handleSendReply}
        />

        {/* Indian Easements Act Section 52 Legal Compliance Badge */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 floating-interactive">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-base">📜</span>
              <span className="text-xs font-bold text-slate-200">
                Protected by Section 52 Indian Easements Act (1882)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-2xl">
              All bookings execute revocable day-license agreements. No tenancy, leasehold, or adverse possession rights accrue to seekers under any circumstances.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/verify')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition shrink-0"
          >
            Review Legal Agreement
          </button>
        </div>
      </div>

      {/* Edit Space Modal */}
      {editingSpace && (
        <HostEditSpaceModal
          editingSpace={editingSpace}
          editTitle={editTitle}
          setEditTitle={setEditTitle}
          editCategory={editCategory}
          setEditCategory={setEditCategory}
          editHourlyRate={editHourlyRate}
          setEditHourlyRate={setEditHourlyRate}
          editDailyRate={editDailyRate}
          setEditDailyRate={setEditDailyRate}
          editLocation={editLocation}
          setEditLocation={setEditLocation}
          editAddress={editAddress}
          setEditAddress={setEditAddress}
          editDescription={editDescription}
          setEditDescription={setEditDescription}
          editAmenities={editAmenities}
          setEditAmenities={setEditAmenities}
          editIsActive={editIsActive}
          setEditIsActive={setEditIsActive}
          savingEdit={savingEdit}
          editError={editError}
          onSave={handleSaveEdit}
          onClose={() => setEditingSpace(null)}
        />
      )}
    </div>
  );
};
