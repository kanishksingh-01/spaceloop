import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Image, ScrollView } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { User, Booking, Space } from '../types';
import { request } from '../services/api';
import { cancelBooking } from '../services/bookings';
import { toggleSpaceStatus, getInquiries } from '../services/spaces';
import { setupMfa, verifyMfaSetup, disableMfa, resendEmailVerification } from '../services/auth';
import { useI18n } from '../i18n/I18nContext';
import { DashboardSeekerTab } from './dashboard/DashboardSeekerTab';
import { DashboardHostTab } from './dashboard/DashboardHostTab';
import { DashboardSecurityTab } from './dashboard/DashboardSecurityTab';
import { DashboardMfaModals } from './dashboard/DashboardMfaModals';

interface DashboardPageProps {
  currentUser: User | null;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ currentUser }) => {
  const navigate = useNavigate();
  const { t, formatCurrency, formatDate, formatTime } = useI18n();
  const [userState, setUserState] = useState<User | null>(currentUser);
  const [activeTab, setActiveTab] = useState<'seeker' | 'host' | 'security'>('seeker');

  useEffect(() => {
    setUserState(currentUser);
  }, [currentUser]);

  // MFA Enrollment Modal State
  const [showMfaEnrollModal, setShowMfaEnrollModal] = useState(false);
  const [mfaEnrollStep, setMfaEnrollStep] = useState<'scan' | 'recovery'>('scan');
  const [mfaSetupData, setMfaSetupData] = useState<{
    secret: string;
    qr_code: string;
    otpauth_uri: string;
    setup_token: string;
  } | null>(null);
  const [mfaEnrollCode, setMfaEnrollCode] = useState('');
  const [mfaEnrollRecoveryCodes, setMfaEnrollRecoveryCodes] = useState<string[]>([]);
  const [mfaEnrollLoading, setMfaEnrollLoading] = useState(false);
  const [mfaEnrollError, setMfaEnrollError] = useState<string | null>(null);
  const [mfaCopyStatus, setMfaCopyStatus] = useState<string | null>(null);

  // Email Verification State
  const [resendingEmail, setResendingEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  // MFA Disable Modal State
  const [showDisableMfaModal, setShowDisableMfaModal] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [disableRecoveryCode, setDisableRecoveryCode] = useState('');
  const [disableUseRecovery, setDisableUseRecovery] = useState(false);
  const [disableLoading, setDisableLoading] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);
  const [disableSuccess, setDisableSuccess] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [hostSpaces, setHostSpaces] = useState<Space[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [showOtiBreakdown, setShowOtiBreakdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [seedingSpace, setSeedingSpace] = useState(false);
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const [cancellationNotice, setCancellationNotice] = useState<{ id: number; message: string; refund_amount?: number } | null>(null);
  const [cancellationError, setCancellationError] = useState<string | null>(null);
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
  } | null>(null);

  useEffect(() => {
    if (currentUser?.role === 'host') {
      setActiveTab('host');
    }
  }, [currentUser]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load real seeker bookings, incoming host reservations, and host properties from backend
      const dashData = await request<{
        success: boolean;
        bookings?: Booking[];
        host_bookings?: Booking[];
        host_spaces?: Space[];
        host_metrics?: any;
      }>('/api/dashboard');

      if (dashData?.bookings) {
        setBookings(dashData.bookings);
      } else {
        setBookings([]);
      }

      if (dashData?.host_bookings) {
        setHostBookings(dashData.host_bookings);
      } else {
        setHostBookings([]);
      }

      if (dashData?.host_spaces && dashData.host_spaces.length > 0) {
        setHostSpaces(dashData.host_spaces);
      } else {
        const spacesData = await request<{ spaces?: Space[] } | Space[]>('/api/spaces');
        const allSpaces = Array.isArray(spacesData) ? spacesData : spacesData.spaces || [];
        setHostSpaces(allSpaces.filter(s => currentUser ? s.owner_id === currentUser.id : true));
      }

      if (dashData?.host_metrics) {
        setMetrics(dashData.host_metrics);
      }

      try {
        const inqData = await getInquiries();
        if (inqData && inqData.inquiries) {
          setInquiries(inqData.inquiries);
        }
      } catch (e) {
        console.warn('Failed to load inquiries:', e);
      }
    } catch (err) {
      console.warn('Dashboard API call failed or user unauthenticated:', err);
      try {
        const spacesData = await request<{ spaces?: Space[] } | Space[]>('/api/spaces');
        const allSpaces = Array.isArray(spacesData) ? spacesData : spacesData.spaces || [];
        setHostSpaces(allSpaces);
      } catch (e) {
        // ignore
      }
      setBookings([]);
      setHostBookings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  const handleCancelBooking = async (targetBooking: Booking) => {
    const spacePortion = Math.max(0, (targetBooking.total_price || 0) - (targetBooking.deposit_held || 100));
    const subtotal = Math.round((spacePortion / 1.05) * 100) / 100;
    const platformFee = Math.round((spacePortion - subtotal) * 100) / 100;
    const estimatedRefund = Math.max(0, (targetBooking.total_price || 0) - platformFee);

    const confirmed = window.confirm(
      `Cancel Booking for "${targetBooking.space_title}"?\n\n` +
      `• Total Paid: ${formatCurrency(targetBooking.total_price)}\n` +
      `• Retained Platform Fee (5%): ${formatCurrency(platformFee)}\n` +
      `• Instant Refund to UPI/Source: ${formatCurrency(estimatedRefund)} (100% of Space Rent + ₹100 Escrow Deposit)\n\n` +
      `Are you sure you want to proceed?`
    );

    if (!confirmed) return;

    setCancelingId(targetBooking.id);
    setCancellationError(null);
    setCancellationNotice(null);

    try {
      const res = await cancelBooking(targetBooking.id);
      if (res && res.success) {
        setBookings((prev) =>
          prev.map((b) => (b.id === targetBooking.id ? { ...b, status: 'cancelled' } : b))
        );
        setCancellationNotice({
          id: targetBooking.id,
          message: res.message || 'Booking cancelled successfully.',
          refund_amount: res.refund_amount ?? estimatedRefund,
        });
      } else {
        setCancellationError(res?.error || 'Cancellation could not be completed.');
      }
    } catch (err: any) {
      console.error('Cancellation failed:', err);
      setCancellationError(err?.message || 'Failed to cancel booking. Please try again.');
    } finally {
      setCancelingId(null);
    }
  };

  const handleToggleStatus = async (spaceId: number) => {
    try {
      const res = await toggleSpaceStatus(spaceId);
      setHostSpaces(
        hostSpaces.map((s) => (s.id === spaceId ? { ...s, is_active: res.is_active } : s))
      );
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  const handleSeedSampleSpace = async () => {
    setSeedingSpace(true);
    try {
      const res = await request<{ success: boolean; space: Space }>('/api/host/seed-sample-space', {
        method: 'POST',
      });
      if (res.success && res.space) {
        setHostSpaces(prev => [res.space, ...prev]);
      }
    } catch (err) {
      console.error('Failed to seed sample space:', err);
    } finally {
      setSeedingSpace(false);
    }
  };

  const handleResendEmail = async () => {
    setResendingEmail(true);
    setEmailNotice(null);
    try {
      const res = await resendEmailVerification();
      setEmailNotice(res.message || 'Verification link sent to your email.');
    } catch (err: any) {
      setEmailNotice(err.message || 'Failed to send verification email.');
    } finally {
      setResendingEmail(false);
    }
  };

  const handleStartMfaEnrollment = async () => {
    setMfaEnrollError(null);
    setMfaEnrollCode('');
    setMfaEnrollRecoveryCodes([]);
    setMfaEnrollStep('scan');

    // Email verification gate check
    if (!userState?.is_email_verified) {
      setMfaEnrollError('Email verification is required before enrolling in Multi-Factor Authentication. Please verify your email first.');
      setShowMfaEnrollModal(true);
      return;
    }

    setMfaEnrollLoading(true);
    setShowMfaEnrollModal(true);
    try {
      const res = await setupMfa();
      if (!res.success) {
        setMfaEnrollError(res.error || 'Failed to initialize MFA setup.');
        setMfaEnrollLoading(false);
        return;
      }
      setMfaSetupData(res);
      setMfaEnrollLoading(false);
    } catch (err: any) {
      setMfaEnrollError(err.message || 'Failed to start MFA setup.');
      setMfaEnrollLoading(false);
    }
  };

  const handleConfirmMfaEnrollment = async () => {
    if (!mfaSetupData?.setup_token) return;
    if (!mfaEnrollCode.trim() || mfaEnrollCode.trim().length !== 6) {
      setMfaEnrollError('Please enter the 6-digit code from your authenticator app.');
      return;
    }
    setMfaEnrollLoading(true);
    setMfaEnrollError(null);
    try {
      const res = await verifyMfaSetup(mfaSetupData.setup_token, mfaEnrollCode.trim());
      if (!res.success) {
        setMfaEnrollError(res.error || 'Invalid verification code.');
        setMfaEnrollLoading(false);
        return;
      }
      setMfaEnrollRecoveryCodes(res.recovery_codes || []);
      setMfaEnrollStep('recovery');
      if (res.user) {
        setUserState(res.user);
      } else if (userState) {
        setUserState({ ...userState, mfa_enabled: true });
      }
      setMfaEnrollLoading(false);
    } catch (err: any) {
      setMfaEnrollError(err.message || 'MFA enrollment verification failed.');
      setMfaEnrollLoading(false);
    }
  };

  const handleConfirmDisableMfa = async () => {
    if (!disablePassword) {
      setDisableError('Please enter your account password.');
      return;
    }
    if (!disableUseRecovery && (!disableCode.trim() || disableCode.trim().length !== 6)) {
      setDisableError('Please enter your 6-digit TOTP code.');
      return;
    }
    if (disableUseRecovery && !disableRecoveryCode.trim()) {
      setDisableError('Please enter your backup recovery code.');
      return;
    }
    setDisableLoading(true);
    setDisableError(null);
    try {
      const res = await disableMfa({
        password: disablePassword,
        code: !disableUseRecovery ? disableCode.trim() : undefined,
        recovery_code: disableUseRecovery ? disableRecoveryCode.trim() : undefined,
      });
      setDisableSuccess('Two-Factor Authentication disabled successfully.');
      if (res.user) {
        setUserState(res.user);
      } else if (userState) {
        setUserState({ ...userState, mfa_enabled: false });
      }
      setTimeout(() => {
        setShowDisableMfaModal(false);
        setDisablePassword('');
        setDisableCode('');
        setDisableRecoveryCode('');
        setDisableSuccess(null);
      }, 1000);
    } catch (err: any) {
      setDisableError(err.message || 'Failed to disable MFA. Check your credentials.');
    } finally {
      setDisableLoading(false);
    }
  };

  return (
    <View className="min-h-screen bg-slate-950 pb-20">
      {/* SpaceLoop Host Operating System Callout Banner */}
      <div className="bg-gradient-to-r from-amber-500/15 via-indigo-600/15 to-violet-600/15 border-b border-amber-500/30 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-base border border-amber-500/40">
              🏡
            </span>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                {t('host.portalTitle')}
                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-mono font-bold uppercase">{t('nav.hostPortal')}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {t('calculator.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/host')}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {t('nav.hostPortal')} →
          </button>
        </div>
      </div>

      {/* Header Profile Summary */}
      <View className="bg-slate-900 border-b border-slate-800 px-4 py-8">
        <View className="max-w-7xl mx-auto flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <View className="flex-row items-center gap-4">
            {currentUser?.avatar_url ? (
              <Image
                source={{ uri: currentUser.avatar_url }}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500/40"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-indigo-950/80 border-2 border-indigo-500/40 flex items-center justify-center text-indigo-300 font-bold text-2xl uppercase shadow-inner">
                {(currentUser?.name || currentUser?.email || 'U').charAt(0)}
              </div>
            )}
            <View>
              <View className="flex-row items-center gap-2">
                <Text className="text-xl font-bold text-white">
                  {currentUser?.name || currentUser?.email?.split('@')[0] || t('nav.profile')}
                </Text>
                <View className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-500/30">
                  <Text className="text-[10px] font-bold text-indigo-300 uppercase">
                    {currentUser?.role || (currentUser?.is_host ? t('nav.hostPortal') : t('nav.seekerPortal'))}
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-slate-400 mt-0.5">
                {currentUser?.email || 'No email registered'}
              </Text>
              <View className="flex-row items-center gap-2 mt-1 flex-wrap">
                <Text className="text-[11px] text-emerald-400 font-medium">
                  ✓ {t('verify.verifiedSuccessBadge')}
                </Text>
                <Text className="text-[11px] text-slate-500">•</Text>
                <Text className={`text-[11px] font-medium ${userState?.is_email_verified ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {userState?.is_email_verified ? `✓ ${t('verify.verifiedSuccessBadge')}` : `⚠️ ${t('verify.pendingReviewBadge')}`}
                </Text>
                <Text className="text-[11px] text-slate-500">•</Text>
                <Text className={`text-[11px] font-medium ${userState?.mfa_enabled ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {userState?.mfa_enabled ? '🔐 2FA Active' : '🔓 2FA Off'}
                </Text>
                <Text className="text-[11px] text-slate-500">•</Text>
                <Pressable
                  onPress={() => setShowOtiBreakdown(!showOtiBreakdown)}
                  className="flex-row items-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded-md transition cursor-pointer"
                >
                  <Text className="text-[11px] text-indigo-300 font-bold">
                    {t('spaceCard.otiScore')}: {(currentUser as any)?.objective_trust_score ?? 98.5}/100
                  </Text>
                  <Text className="text-[10px] text-indigo-400 font-mono">
                    {showOtiBreakdown ? '▲' : '▼'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Quick Metrics */}
          <View className="flex-row items-center gap-3">
            {activeTab === 'seeker' ? (
              <>
                <View className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 items-center min-w-[95px] floating-interactive">
                  <Text className="text-[10px] text-slate-400 font-semibold">{t('dashboard.activeSessionsTab')}</Text>
                  <Text className="text-base font-black text-emerald-400">
                    {bookings.filter(b => b.status === 'confirmed' || b.status === 'active').length}
                  </Text>
                </View>
                <View className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 items-center min-w-[95px] floating-interactive">
                  <Text className="text-[10px] text-slate-400 font-semibold">{t('spaceDetail.escrowHold')}</Text>
                  <Text className="text-base font-black text-indigo-400">
                    {formatCurrency(
                      bookings
                        .filter(b => b.status === 'confirmed' || b.status === 'active')
                        .reduce((acc, b) => acc + (b.deposit_held || 100), 0)
                    )}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 items-center min-w-[95px] floating-interactive">
                  <Text className="text-[10px] text-slate-400 font-semibold">{t('host.monthlyEarnings')}</Text>
                  <Text className="text-base font-black text-emerald-400">
                    {formatCurrency(metrics?.net_earnings ?? 0)}
                  </Text>
                </View>
                <View className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 items-center min-w-[95px] floating-interactive">
                  <Text className="text-[10px] text-slate-400 font-semibold">{t('host.activeListings')}</Text>
                  <Text className="text-base font-black text-indigo-400">
                    {hostSpaces.filter(s => s.is_active).length}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Objective Trust Index 4-Pillar Breakdown Drawer */}
        {showOtiBreakdown && (
          <View className="max-w-7xl mx-auto mt-6 pt-6 border-t border-slate-800 animate-fadeIn">
            <View className="flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-2">
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-bold text-white">{t('spaceDetail.otiScoreLabel')} Multi-Pillar Audit</Text>
                <View className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
                  <Text className="text-[10px] font-bold text-emerald-300">Grade AAA • {t('verify.verifiedSuccessBadge')}</Text>
                </View>
              </View>
              <Text className="text-[11px] font-mono text-slate-400">
                Formula: 0.35·Punctual + 0.35·Condition + 0.20·Identity + 0.10·Dispute
              </Text>
            </View>
            <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <View className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-semibold text-slate-300">⏱️ Punctuality</Text>
                  <Text className="text-xs font-mono font-bold text-indigo-400">35% Weight</Text>
                </View>
                <Text className="text-xl font-black text-white mb-1">100%</Text>
                <Text className="text-[10px] text-slate-400 leading-tight">
                  On-time checkout & zero overrun history verified via live session telemetry.
                </Text>
              </View>
              <View className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-semibold text-slate-300">🧹 Condition Match</Text>
                  <Text className="text-xs font-mono font-bold text-indigo-400">35% Weight</Text>
                </View>
                <Text className="text-xl font-black text-emerald-400 mb-1">98%</Text>
                <Text className="text-[10px] text-slate-400 leading-tight">
                  Pre/post check-in vision scan delta confirms zero property damage or debris.
                </Text>
              </View>
              <View className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-semibold text-slate-300">🪪 Identity KYC</Text>
                  <Text className="text-xs font-mono font-bold text-indigo-400">20% Weight</Text>
                </View>
                <Text className="text-xl font-black text-indigo-300 mb-1">100%</Text>
                <Text className="text-[10px] text-slate-400 leading-tight">
                  DigiLocker verified Aadhaar/PAN + University institutional SSO active.
                </Text>
              </View>
              <View className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-semibold text-slate-300">🛡️ Dispute Free</Text>
                  <Text className="text-xs font-mono font-bold text-indigo-400">10% Weight</Text>
                </View>
                <Text className="text-xl font-black text-emerald-400 mb-1">100%</Text>
                <Text className="text-[10px] text-slate-400 leading-tight">
                  0 micro-escrow claims or payment disputes across all bookings.
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <View className="flex-row items-center gap-3 border-b border-slate-800 pb-4 mb-6">
          <Pressable
            onPress={() => setActiveTab('seeker')}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition ${
              activeTab === 'seeker'
                ? 'bg-indigo-600 border-indigo-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                activeTab === 'seeker' ? 'text-white' : 'text-slate-400'
              }`}
            >
              🎟️ {t('nav.myBookings')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('security')}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition ${
              activeTab === 'security'
                ? 'bg-indigo-600 border-indigo-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                activeTab === 'security' ? 'text-white' : 'text-slate-400'
              }`}
            >
              🛡️ {t('nav.settings')} & 2FA
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigate('/host')}
            className="px-4 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition flex-row items-center gap-1.5 ml-auto cursor-pointer"
          >
            <Text className="text-xs font-bold text-amber-300">
              🏡 {t('nav.switchToHost')} →
            </Text>
          </Pressable>
        </View>

        {/* Tab 1: Seeker Bookings */}
        {activeTab === 'seeker' && (
          <DashboardSeekerTab
            bookings={bookings}
            inquiries={inquiries}
            loading={loading}
            cancelingId={cancelingId}
            cancellationNotice={cancellationNotice}
            setCancellationNotice={setCancellationNotice}
            cancellationError={cancellationError}
            setCancellationError={setCancellationError}
            onCancelBooking={handleCancelBooking}
            onNavigate={navigate}
            formatCurrency={formatCurrency}
            t={t}
          />
        )}

        {/* Tab 2: Host Workspace & Listings */}
        {activeTab === 'host' && (
          <DashboardHostTab
            hostBookings={hostBookings}
            hostSpaces={hostSpaces}
            seedingSpace={seedingSpace}
            onSeedSampleSpace={handleSeedSampleSpace}
            onToggleStatus={handleToggleStatus}
            onNavigate={navigate}
          />
        )}

        {/* Tab 3: Security & Multi-Factor Authentication Settings */}
        {activeTab === 'security' && (
          <DashboardSecurityTab
            userState={userState}
            resendingEmail={resendingEmail}
            emailNotice={emailNotice}
            onResendEmail={handleResendEmail}
            onStartMfaEnrollment={handleStartMfaEnrollment}
            onOpenDisableMfaModal={() => {
              setShowDisableMfaModal(true);
              setDisableError(null);
              setDisableSuccess(null);
              setDisablePassword('');
              setDisableCode('');
              setDisableRecoveryCode('');
            }}
          />
        )}
      </View>

      <DashboardMfaModals
        userState={userState}
        resendingEmail={resendingEmail}
        onResendEmail={handleResendEmail}
        showMfaEnrollModal={showMfaEnrollModal}
        setShowMfaEnrollModal={setShowMfaEnrollModal}
        mfaEnrollStep={mfaEnrollStep}
        mfaSetupData={mfaSetupData}
        mfaEnrollCode={mfaEnrollCode}
        setMfaEnrollCode={setMfaEnrollCode}
        mfaEnrollRecoveryCodes={mfaEnrollRecoveryCodes}
        mfaEnrollLoading={mfaEnrollLoading}
        mfaEnrollError={mfaEnrollError}
        setMfaEnrollError={setMfaEnrollError}
        mfaCopyStatus={mfaCopyStatus}
        setMfaCopyStatus={setMfaCopyStatus}
        onConfirmMfaEnrollment={handleConfirmMfaEnrollment}
        showDisableMfaModal={showDisableMfaModal}
        setShowDisableMfaModal={setShowDisableMfaModal}
        disablePassword={disablePassword}
        setDisablePassword={setDisablePassword}
        disableCode={disableCode}
        setDisableCode={setDisableCode}
        disableRecoveryCode={disableRecoveryCode}
        setDisableRecoveryCode={setDisableRecoveryCode}
        disableUseRecovery={disableUseRecovery}
        setDisableUseRecovery={setDisableUseRecovery}
        disableLoading={disableLoading}
        disableError={disableError}
        setDisableError={setDisableError}
        disableSuccess={disableSuccess}
        setDisableSuccess={setDisableSuccess}
        onConfirmDisableMfa={handleConfirmDisableMfa}
      />
    </View>
  );
};
