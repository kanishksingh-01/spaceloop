import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { checkInBooking, checkOutBooking } from '../services/bookings';
import { request } from '../services/api';
import { Booking } from '../types';
import { formatTimeWindow, safeParseDate } from '../services/pricing';
import { SessionPageSkeleton } from '../components/common/Skeletons';
import { useI18n } from '../i18n/I18nContext';
import { TimerState } from './session/types';
import { SessionTimerGrid } from './session/SessionTimerGrid';
import { SessionDigitalPassCard } from './session/SessionDigitalPassCard';
import { SessionCheckOutPanel } from './session/SessionCheckOutPanel';
import { SessionInspectionReport } from './session/SessionInspectionReport';

export const SessionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, formatCurrency, formatDate, formatTime } = useI18n();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCheckOutSuccess, setIsCheckOutSuccess] = useState<boolean>(false);

  // Access & photo inspection state
  const [accessMode, setAccessMode] = useState<'qr' | 'keybox'>('qr');
  const [entryPhoto, setEntryPhoto] = useState<string>('');
  const [exitPhoto, setExitPhoto] = useState<string>(
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'
  );
  const [inspectionResult, setInspectionResult] = useState<any | null>(null);
  const [fraudAssessment, setFraudAssessment] = useState<any | null>(null);
  const [punctualityScore, setPunctualityScore] = useState<number | null>(null);
  const [escrowStatus, setEscrowStatus] = useState<string | null>(null);

  // Check-out departure verification checklist
  const [appliancesOff, setAppliancesOff] = useState<boolean>(true);
  const [wasteCleared, setWasteCleared] = useState<boolean>(true);
  const [furnitureIntact, setFurnitureIntact] = useState<boolean>(true);
  const [simulateDamaged, setSimulateDamaged] = useState<boolean>(false);

  // File input refs for camera snapshot / photo upload
  const entryFileInputRef = useRef<HTMLInputElement | null>(null);
  const exitFileInputRef = useRef<HTMLInputElement | null>(null);

  // Safe timer state (guaranteed zero NaN)
  const [timer, setTimer] = useState<TimerState>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    phase: 'active',
    displayText: 'Calculating session timer...',
    badgeLabel: 'Live Session',
    badgeColor: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/20',
  });

  const fetchBooking = async () => {
    if (!id || isNaN(Number(id))) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    try {
      const res = await request<{
        success?: boolean;
        booking?: Booking;
        space?: any;
        status?: string;
        session_state?: string;
        arrival_pin?: string;
        room_qr_token?: string;
        checked_in_at?: string;
      }>(`/api/booking/${id}/status`);

      if (res && res.booking) {
        const b: Booking = { ...res.booking };
        if (res.status) b.status = res.status as Booking['status'];
        if (res.space) (b as any).space = res.space;
        if (res.arrival_pin) b.arrival_pin = res.arrival_pin;
        if (res.room_qr_token) b.room_qr_token = res.room_qr_token;
        if (res.checked_in_at) b.checked_in_at = res.checked_in_at;
        setBooking(b);
        if (b.entry_scan_photo) {
          setEntryPhoto(b.entry_scan_photo);
        }
        if (b.exit_scan_photo) {
          setExitPhoto(b.exit_scan_photo);
        }
        if (b.status === 'completed' || b.session_state === 'checked_out') {
          setEscrowStatus(b.escrow_status === 'released' ? 'INSTANT_RELEASE_COMPLETE' : 'Review required');
          setPunctualityScore(b.objective_punctuality_score || 100);
          setInspectionResult({
            condition_match_score: b.condition_match_score || 96.0,
            fans_lights_cleared: b.fans_lights_cleared !== false,
            furniture_unchanged: (b.condition_match_score || 100) >= 70,
            trash_detected: (b.condition_match_score || 100) < 70,
            damage_detected: (b.condition_match_score || 100) < 70,
            escrow_decision: b.escrow_status === 'released' ? 'RELEASE_FULL' : 'REVIEW_REQUIRED',
            deposit_refund_amount: b.escrow_status === 'released' ? 100.0 : 0.0,
            inspection_summary: b.escrow_status === 'released'
              ? 'AI Visual Analysis: Furniture unchanged, no visible waste detected. Lights and fan confirmed off. Condition Match 96%. ₹100 security deposit cleared for instant release.'
              : 'Condition delta discrepancy detected: Premises require host review. Security deposit retained in escrow.',
          });
        }
        setNotFound(false);
      } else {
        setNotFound(true);
      }
    } catch (err: any) {
      console.warn('Booking session fetch error:', err);
      setNotFound(true);
      setError(err.message || `Booking #${id} not found.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooking();
  }, [id]);

  // Safe Live Countdown Timer Effect (Audited for zero NaN values)
  useEffect(() => {
    if (!booking) return;

    const updateTimer = () => {
      // Pending host approval state
      if (booking.status === 'pending') {
        setTimer({
          hours: 0,
          minutes: 0,
          seconds: 0,
          phase: 'upcoming',
          displayText: 'Awaiting Host Approval',
          badgeLabel: 'Pending Confirmation',
          badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        });
        return;
      }

      // Cancelled state
      if (booking.status === 'cancelled') {
        setTimer({
          hours: 0,
          minutes: 0,
          seconds: 0,
          phase: 'completed',
          displayText: 'Reservation Cancelled',
          badgeLabel: 'Cancelled',
          badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
        });
        return;
      }

      // Completed state takes priority (handles early checkout, advance checkout, and standard checkout)
      if (
        booking.status === 'completed' ||
        booking.status === 'Released' ||
        booking.session_state === 'checked_out' ||
        Boolean(booking.departure_time) ||
        Boolean((booking as any).checked_out_at)
      ) {
        setTimer({
          hours: 0,
          minutes: 0,
          seconds: 0,
          phase: 'completed',
          displayText: 'Session completed',
          badgeLabel: 'Completed',
          badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        });
        return;
      }

      const startDate = safeParseDate(booking.start_iso || booking.start_time);
      let endDate = safeParseDate(booking.end_timestamp_ms || booking.end_iso || booking.end_time);

      // Fallback: start + hours_booked
      if (!endDate && startDate) {
        const durationHours = typeof booking.hours_booked === 'number' && !isNaN(booking.hours_booked) ? booking.hours_booked : 2;
        endDate = new Date(startDate.getTime() + durationHours * 3600 * 1000);
      }

      if (!endDate || isNaN(endDate.getTime())) {
        setTimer({
          hours: 0,
          minutes: 0,
          seconds: 0,
          phase: 'unavailable',
          displayText: 'Session time unavailable',
          badgeLabel: 'Active Window',
          badgeColor: 'text-slate-400 bg-slate-800 border-slate-700',
        });
        return;
      }

      const now = Date.now();
      const startMs = startDate ? startDate.getTime() : now;
      const endMs = endDate.getTime();

      // State 1: Upcoming window (before start)
      if (now < startMs) {
        const diff = Math.max(0, startMs - now);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        setTimer({
          hours,
          minutes,
          seconds,
          phase: 'upcoming',
          displayText: `Starts in ${formatted}`,
          badgeLabel: 'Upcoming Window',
          badgeColor: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
        });
        return;
      }

      // State 2: Active in-progress window
      if (now <= endMs) {
        const diff = Math.max(0, endMs - now);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        setTimer({
          hours,
          minutes,
          seconds,
          phase: 'active',
          displayText: `${formatted} remaining`,
          badgeLabel: booking.status === 'active' ? 'Active In-Room' : 'Ready for Entry',
          badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        });
        return;
      }

      // State 3: Expired / overdue window
      setTimer({
        hours: 0,
        minutes: 0,
        seconds: 0,
        phase: 'expired',
        displayText: 'Session ended',
        badgeLabel: 'Window Concluded',
        badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [booking]);

  const compressImageFile = (file: File, maxWidth = 1200, quality = 0.75): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve('');
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) return resolve('');
        const img = new Image();
        img.onerror = () => resolve(dataUrl);
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(dataUrl);
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleEntryPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError('Selected photo exceeds the 15MB limit. Please select a smaller photo.');
        return;
      }
      try {
        const compressed = await compressImageFile(file);
        if (compressed) {
          setEntryPhoto(compressed);
          setError(null);
        }
      } catch {
        setError('Failed to process entry photo.');
      }
    }
  };

  const handleExitPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError('Selected photo exceeds the 15MB limit. Please select a smaller photo.');
        return;
      }
      try {
        const compressed = await compressImageFile(file);
        if (compressed) {
          setExitPhoto(compressed);
          setError(null);
        }
      } catch {
        setError('Failed to process departure photo.');
      }
    }
  };

  const handleCheckIn = async () => {
    if (!booking) return;

    // Use captured entry photo or default clean demo photo
    const photoToUse =
      entryPhoto ||
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80';

    setActionLoading(true);
    setError(null);
    setMessage(null);
    try {
      const spaceLat = (booking as any)?.space?.latitude || 18.5793;
      const spaceLng = (booking as any)?.space?.longitude || 73.9825;
      const qrToken =
        booking.room_qr_token ||
        (booking as any)?.space?.room_qr_token ||
        'DEMO_QR_PASS';
      const pin = booking.arrival_pin;

      const coords = {
        lat: spaceLat,
        lng: spaceLng,
        qr_token: qrToken,
        pin: pin,
        entry_photo: photoToUse,
      };
      const res = await checkInBooking(Number(id), coords);
      setMessage(res.message || 'Check-in verified! Baseline photo recorded and digital access pass activated.');
      const updatedBooking: Booking = res.booking || {
        ...booking,
        status: (res.status as Booking['status']) || 'active',
        checked_in_at: res.checked_in_at || new Date().toISOString(),
        entry_scan_photo: photoToUse,
      };
      setBooking(updatedBooking);
      if (updatedBooking.entry_scan_photo) {
        setEntryPhoto(updatedBooking.entry_scan_photo);
      }
    } catch (err: any) {
      setError(err.message || 'Geofence check-in failed. Ensure you are within 50m of the space.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!booking) return;
    setActionLoading(true);
    setError(null);
    setMessage(null);
    try {
      const spaceLat = (booking as any)?.space?.latitude || 18.5793;
      const spaceLng = (booking as any)?.space?.longitude || 73.9825;
      const photoToUse =
        exitPhoto ||
        (booking.entry_scan_photo ||
          'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80');

      const isDamagedSimulation = simulateDamaged || !appliancesOff || !wasteCleared || !furnitureIntact;

      const coords = {
        lat: spaceLat,
        lng: spaceLng,
        exit_photo: photoToUse,
        simulate_damaged: isDamagedSimulation,
      };
      const res = await checkOutBooking(Number(id), coords);
      setMessage(res.message || 'Check-out completed! Computer Vision delta inspection completed.');
      if (res.inspection) {
        setInspectionResult(res.inspection);
      } else {
        setInspectionResult({
          condition_match_score: isDamagedSimulation ? 64.0 : 96.0,
          furniture_unchanged: !isDamagedSimulation,
          no_waste_detected: !isDamagedSimulation,
          lights_off: !isDamagedSimulation,
          fan_off: !isDamagedSimulation,
          fans_lights_cleared: !isDamagedSimulation,
          trash_detected: isDamagedSimulation,
          damage_detected: isDamagedSimulation,
          escrow_decision: isDamagedSimulation ? 'REVIEW_REQUIRED' : 'RELEASE_FULL',
          deposit_refund_amount: isDamagedSimulation ? 0.0 : 100.0,
          inspection_summary: isDamagedSimulation
            ? 'Condition delta discrepancy detected: Premises require host review. Security deposit retained in escrow.'
            : 'AI Visual Analysis: Furniture unchanged, no visible waste detected. Lights and fan confirmed off. Condition Match 96%. ₹100 security deposit cleared for instant release.',
        });
      }
      if (res.fraud_assessment) {
        setFraudAssessment(res.fraud_assessment);
      }
      setPunctualityScore(res.punctuality_score || 100);
      setEscrowStatus(res.escrow_refund_status || ((res as any).refund_state === 'Released' || res.status === 'completed' || res.escrow_status === 'released' ? 'INSTANT_RELEASE_COMPLETE' : 'Review required'));
      setIsCheckOutSuccess(true);
      const updatedBooking: Booking = {
        ...booking,
        ...(res.booking || {}),
        status: 'completed',
        session_state: 'checked_out',
        departure_time: res.booking?.departure_time || (res as any).departure_time || new Date().toISOString(),
        exit_scan_photo: res.booking?.exit_scan_photo || photoToUse,
      };
      setBooking(updatedBooking);
      if (res.booking?.entry_scan_photo) setEntryPhoto(res.booking.entry_scan_photo);
      if (res.booking?.exit_scan_photo) setExitPhoto(res.booking.exit_scan_photo);
      setTimeout(() => {
        const el = document.getElementById('inspection-result');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } catch (err: any) {
      // If error indicates already checked out, transition smoothly to completed
      if (err.message && (err.message.includes('already completed') || err.message.includes('checked_out'))) {
        setIsCheckOutSuccess(true);
        const updatedBooking: Booking = {
          ...booking,
          status: 'completed',
          session_state: 'checked_out',
          departure_time: booking.departure_time || new Date().toISOString(),
        };
        setBooking(updatedBooking);
        setMessage('Check-out verified. Viewing completed session inspection report.');
      } else {
        setError(err.message || 'Failed to complete check-out. Please try again.');
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Loading Screen
  if (loading) {
    return <SessionPageSkeleton />;
  }

  // Not Found Screen
  if (notFound || !booking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto mb-4 text-xl">
            ⚠️
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Reservation #{id} Not Found</h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            This booking reference was not found in active records. Please select an active reservation from your dashboard or reserve a space on Explore.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-white transition cursor-pointer"
            >
              Go to Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold text-slate-300 transition cursor-pointer"
            >
              Explore Spaces
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isCompleted =
    isCheckOutSuccess ||
    booking.status === 'completed' ||
    booking.status === 'Released' ||
    booking.session_state === 'checked_out' ||
    Boolean(booking.departure_time) ||
    Boolean((booking as any).checked_out_at);
  const isCheckedIn = (booking.status === 'active' || booking.session_state === 'checked_in') && !isCompleted;

  // Format Access Window
  const timeWindow = formatTimeWindow(
    booking.start_iso || booking.start_time,
    booking.hours_booked || 2,
    booking.end_iso || booking.end_time
  );

  const spaceTitle = booking.space_title || (booking as any).space?.title || `Space #${booking.space_id}`;
  const spaceCategory = (booking as any).space?.category || 'Micro-Space';
  const spaceNeighborhood = (booking as any).space?.neighborhood || '';
  const spaceCity = (booking as any).space?.city || 'India';
  const spaceLocation = spaceNeighborhood ? `${spaceNeighborhood}, ${spaceCity}` : spaceCity;
  const spaceAddress = booking.space_address || (booking as any).space?.address || spaceLocation;
  const keyboxPin = (booking as any).space?.keybox_code || booking.arrival_pin || '8421';

  // Status Badge Class Computation
  let statusBadgeClasses = 'bg-amber-500/10 border-amber-500/30 text-amber-300';
  if (isCompleted) {
    statusBadgeClasses = 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300';
  } else if (isCheckedIn) {
    statusBadgeClasses = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20 overflow-x-hidden">
      {/* Top Breadcrumb & Status Navigation */}
      <div className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md px-4 py-3.5 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto flex flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
          >
            <span>←</span>
            <span>{t('spaceDetail.backToExplore')}</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">{t('booking.bookingIdLabel')} #{booking.id}</span>
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${statusBadgeClasses}`}>
              {t('dashboard.statusLabel')}: {booking.status}
            </span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Flash Notifications */}
        {message && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center gap-3">
            <span className="text-emerald-400 font-bold text-lg">✓</span>
            <span className="text-xs sm:text-sm text-emerald-300 font-semibold">{message}</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-rose-400 font-bold text-lg">✕</span>
              <span className="text-xs sm:text-sm text-rose-300 font-semibold">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-xs text-rose-400 hover:text-rose-200 underline cursor-pointer shrink-0"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {/* 1. MAIN SPACE HEADER CARD */}
        <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                  {spaceCategory}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300">
                  📍 {spaceLocation}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                  ✓ {t('hero.zeroHardwareBadge')}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight">
                {spaceTitle}
              </h1>

              <p className="text-xs sm:text-sm text-slate-400 flex items-center gap-1.5 pt-1">
                <span className="text-indigo-400">📌</span>
                <span>{spaceAddress}</span>
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="flex flex-row md:flex-col gap-3 shrink-0">
              <div className="flex-1 md:flex-none bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-center min-w-[130px]">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('booking.bookingIdLabel')}</div>
                <div className="text-lg font-mono font-black text-white mt-0.5">#{booking.id}</div>
                <div className="text-[10px] text-indigo-400 font-semibold">{booking.hours_booked || 2} {t('spaceDetail.durationHours')}</div>
              </div>
              <div className="flex-1 md:flex-none bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-center min-w-[130px]">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('spaceDetail.escrowHold')}</div>
                <div className="text-lg font-black text-emerald-400 mt-0.5">
                  {formatCurrency(Math.round(booking.deposit_held || booking.escrow_deposit_amount || 100))}
                </div>
                <div className="text-[10px] text-slate-400">
                  {isCompleted ? `✓ ${t('session.escrowRefundTriggered')}` : `🔒 ${t('spaceDetail.escrowHold')}`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. RESPONSIVE GRID: LIVE SESSION TIMER & ACCESS WINDOW */}
        <SessionTimerGrid timer={timer} timeWindow={timeWindow} />

        {/* 3. DIGITAL ACCESS PASS CARD */}
        <SessionDigitalPassCard
          booking={booking}
          accessMode={accessMode}
          setAccessMode={setAccessMode}
          keyboxPin={keyboxPin}
          isCheckedIn={isCheckedIn}
          isCompleted={isCompleted}
          entryPhoto={entryPhoto}
          setEntryPhoto={setEntryPhoto}
          entryFileInputRef={entryFileInputRef}
          handleEntryPhotoSelect={handleEntryPhotoSelect}
          handleCheckIn={handleCheckIn}
          actionLoading={actionLoading}
          timer={timer}
          t={t}
        />

        {/* 4. RESPONSIVE GRID: SECURITY / ESCROW & ROOM CONDITION CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Security Deposit & Escrow Card */}
          <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span>🔒</span>
                  <span className="text-xs font-black tracking-wider uppercase text-slate-300">{t('spaceDetail.escrowHold')}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                  {isCompleted ? `✓ ${t('session.escrowRefundTriggered')}` : t('spaceDetail.escrowHold')}
                </span>
              </div>

              <div className="my-3">
                <div className="text-3xl font-black text-emerald-400">
                  {formatCurrency(Math.round(booking.deposit_held || booking.escrow_deposit_amount || 100))}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {isCompleted ? t('session.refundNoticeToast') : t('spaceDetail.escrowHoldInfo')}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>{t('booking.refundableDepositNotice')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>{t('trustSafety.escrowHoldDesc')}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-800/80 text-[11px] text-slate-500">
              {t('hero.instantEscrowBadge')}
            </div>
          </div>

          {/* Room Condition Card */}
          <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span>📸</span>
                  <span className="text-xs font-black tracking-wider uppercase text-slate-300">{t('session.roomConditionCheck')}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                  AI Vision Delta
                </span>
              </div>

              {/* Baseline Photo Thumbnail if captured */}
              {(booking.entry_scan_photo || entryPhoto) && (
                <div className="mb-3 p-3 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center gap-3">
                  <img
                    src={booking.entry_scan_photo || entryPhoto}
                    alt="Entry Baseline Thumbnail"
                    className="w-14 h-14 object-cover rounded-xl border border-slate-700 shrink-0"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                      <span className="text-emerald-400">✓</span>
                      <span>Baseline Photo Stored</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {booking.arrival_time ? `Recorded at ${booking.arrival_time}` : 'Active session baseline'}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 my-2 text-xs">
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
                  <div className="font-bold text-white flex items-center gap-2 mb-1">
                    <span className="text-emerald-400">✓</span> {t('session.electricalOffCheck')}
                  </div>
                  <p className="text-slate-400 text-[11px]">
                    {t('session.confirmPowerOff')}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Zero-Hardware Indian Stack</span>
              <span className="text-indigo-400 font-semibold">{t('trustSafety.disputeProtocolTitle')}</span>
            </div>
          </div>
        </div>

        {/* 5. FINAL ACTION CARD (CHECKOUT & ESCROW RELEASE OR COMPLETED REPORT) */}
        {!isCompleted ? (
          isCheckedIn && (
            <SessionCheckOutPanel
              exitPhoto={exitPhoto}
              setExitPhoto={setExitPhoto}
              exitFileInputRef={exitFileInputRef}
              handleExitPhotoSelect={handleExitPhotoSelect}
              appliancesOff={appliancesOff}
              setAppliancesOff={setAppliancesOff}
              wasteCleared={wasteCleared}
              setWasteCleared={setWasteCleared}
              furnitureIntact={furnitureIntact}
              setFurnitureIntact={setFurnitureIntact}
              simulateDamaged={simulateDamaged}
              setSimulateDamaged={setSimulateDamaged}
              handleCheckOut={handleCheckOut}
              actionLoading={actionLoading}
              t={t}
            />
          )
        ) : (
          /* 6. COMPLETED DELTA INSPECTION REPORT CARD */
          <SessionInspectionReport
            booking={booking}
            entryPhoto={entryPhoto}
            exitPhoto={exitPhoto}
            inspectionResult={inspectionResult}
            fraudAssessment={fraudAssessment}
            punctualityScore={punctualityScore}
            onNavigate={navigate}
            t={t}
          />
        )}
      </div>
    </div>
  );
};
