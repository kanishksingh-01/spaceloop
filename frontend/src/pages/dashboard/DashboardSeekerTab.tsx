import React, { useState } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Booking } from '../../types';
import { downloadBookingReceipt } from '../../services/bookings';
import { DashboardBookingSkeleton } from '../../components/common/Skeletons';

interface DashboardSeekerTabProps {
  bookings: Booking[];
  inquiries: any[];
  loading: boolean;
  cancelingId: number | null;
  cancellationNotice: { id: number; message: string; refund_amount?: number } | null;
  setCancellationNotice: (v: { id: number; message: string; refund_amount?: number } | null) => void;
  cancellationError: string | null;
  setCancellationError: (v: string | null) => void;
  onCancelBooking: (booking: Booking) => void;
  onNavigate: (path: string) => void;
  formatCurrency: (amount: number) => string;
  t: (key: string) => string;
}

export const DashboardSeekerTab: React.FC<DashboardSeekerTabProps> = ({
  bookings,
  inquiries,
  loading,
  cancelingId,
  cancellationNotice,
  setCancellationNotice,
  cancellationError,
  setCancellationError,
  onCancelBooking,
  onNavigate,
  formatCurrency,
  t,
}) => {
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<number | null>(null);

  const handleDownloadReceipt = async (bookingId: number) => {
    try {
      setDownloadingReceiptId(bookingId);
      setCancellationError(null);
      await downloadBookingReceipt(bookingId);
    } catch (err: any) {
      setCancellationError(err?.message || 'Unable to download receipt PDF.');
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  return (
    <View className="space-y-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-base font-bold text-white">{t('dashboard.title')}</Text>
        <Pressable onPress={() => onNavigate('/')} className="text-xs text-indigo-400 hover:underline">
          <Text className="text-xs font-medium text-indigo-400">+ {t('hero.findSpaceBtn')}</Text>
        </Pressable>
      </View>

      {cancellationNotice && (
        <View className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex-row items-center justify-between mb-2">
          <View className="flex-1 pr-4">
            <Text className="text-sm font-bold text-emerald-400">✅ Booking Cancelled & Refund Initiated</Text>
            <Text className="text-xs text-emerald-200/90 mt-0.5">
              {cancellationNotice.message}
              {cancellationNotice.refund_amount !== undefined && (() => {
                const cancelledBooking = bookings.find((b) => b.id === cancellationNotice.id);
                const feeDeducted = cancelledBooking
                  ? Math.max(0, (cancelledBooking.total_price || 0) - cancellationNotice.refund_amount)
                  : null;
                return (
                  <Text className="font-bold text-emerald-300">
                    {' '}
                    Refund of {formatCurrency(cancellationNotice.refund_amount)} initiated to your source payment method
                    {feeDeducted !== null && feeDeducted > 0 ? ` (excluding ₹${feeDeducted.toFixed(2)} platform fee)` : ''}.
                  </Text>
                );
              })()}
            </Text>
          </View>
          <Pressable
            onPress={() => setCancellationNotice(null)}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30"
          >
            <Text className="text-xs font-semibold text-emerald-300">Dismiss</Text>
          </Pressable>
        </View>
      )}

      {cancellationError && (
        <View className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex-row items-center justify-between mb-2">
          <View className="flex-1 pr-4">
            <Text className="text-sm font-bold text-rose-400">⚠️ Cancellation Error</Text>
            <Text className="text-xs text-rose-200/90 mt-0.5">{cancellationError}</Text>
          </View>
          <Pressable
            onPress={() => setCancellationError(null)}
            className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30"
          >
            <Text className="text-xs font-semibold text-rose-300">Dismiss</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <DashboardBookingSkeleton count={2} />
      ) : bookings.length === 0 ? (
        <View className="p-8 bg-slate-900 rounded-2xl border border-slate-800 text-center items-center floating-container">
          <Text className="text-3xl mb-2">🎟️</Text>
          <Text className="text-sm font-bold text-white mb-1">{t('dashboard.noActiveSessions')}</Text>
          <Text className="text-xs text-slate-400 mb-4">{t('dashboard.noUpcomingBookings')}</Text>
          <Pressable onPress={() => onNavigate('/')} className="px-4 py-2 bg-indigo-600 rounded-xl">
            <Text className="text-xs font-semibold text-white">{t('dashboard.exploreSpacesBtn')}</Text>
          </Pressable>
        </View>
      ) : (
        bookings.map((b) => (
          <View
            key={b.id}
            className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex-col md:flex-row items-start md:items-center justify-between gap-4 floating-interactive"
          >
            <View className="flex-row items-center gap-4 flex-1">
              <Image
                source={{
                  uri:
                    b.space_photo ||
                    'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=400&q=80',
                }}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <View>
                <View className="flex-row items-center gap-2 mb-1">
                  <Text className="text-base font-bold text-white">{b.space_title}</Text>
                  <View
                    className={`px-2 py-0.5 rounded border ${
                      b.status === 'cancelled'
                        ? 'bg-rose-500/20 border-rose-500/40'
                        : b.status === 'confirmed' || b.status === 'active'
                        ? 'bg-emerald-500/20 border-emerald-500/40'
                        : 'bg-indigo-500/20 border-indigo-500/40'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold uppercase ${
                        b.status === 'cancelled'
                          ? 'text-rose-300'
                          : b.status === 'confirmed' || b.status === 'active'
                          ? 'text-emerald-300'
                          : 'text-indigo-300'
                      }`}
                    >
                      {b.status === 'cancelled' ? 'CANCELLED • REFUNDED' : b.status}
                    </Text>
                  </View>
                </View>
                <Text className="text-xs text-slate-400 mb-1">{b.space_address}</Text>
                <Text className="text-xs font-semibold text-indigo-300">
                  {t('spaceDetail.totalAmount')}: {formatCurrency(b.total_price)} ({formatCurrency(b.deposit_held || 100)}{' '}
                  {t('spaceDetail.escrowHold')})
                </Text>
              </View>
            </View>

            <View className="flex-row flex-wrap items-center gap-2 self-stretch md:self-auto justify-end">
              <Pressable
                onPress={() => handleDownloadReceipt(b.id)}
                disabled={downloadingReceiptId === b.id}
                className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition"
              >
                <Text className="text-xs font-medium text-slate-200">
                  {downloadingReceiptId === b.id ? t('common.loading') : '📄 Receipt PDF'}
                </Text>
              </Pressable>

              {b.status === 'cancelled' ? (
                <View className="px-3.5 py-2 bg-slate-800/80 border border-slate-700/60 rounded-xl">
                  <Text className="text-xs font-medium text-slate-400">↩️ Refund Processed</Text>
                </View>
              ) : (
                <>
                  <Pressable
                    onPress={() => onNavigate(`/session/${b.id}`)}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl transition"
                  >
                    <Text className="text-xs font-bold text-white">
                      {b.status === 'completed' ? '📋 View Report →' : `📱 ${t('dashboard.openDoorPass')} →`}
                    </Text>
                  </Pressable>

                  {b.status !== 'completed' && (
                    <Pressable
                      onPress={() => onCancelBooking(b)}
                      disabled={cancelingId === b.id}
                      className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition"
                    >
                      <Text className="text-xs font-medium text-rose-300">
                        {cancelingId === b.id ? t('common.loading') : t('dashboard.cancelBooking')}
                      </Text>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </View>
        ))
      )}

      {/* Direct Inquiries Sent to Hosts */}
      <View className="mt-8 pt-6 border-t border-slate-800/80">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-base font-bold text-white">Direct Host Inquiries</Text>
            <Text className="text-xs text-slate-400">Questions you asked hosts with instant AI-grounded answers</Text>
          </View>
          {inquiries.length > 0 && (
            <View className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-500/30">
              <Text className="text-xs font-bold text-indigo-300">
                {inquiries.length} {inquiries.length === 1 ? 'Inquiry' : 'Inquiries'}
              </Text>
            </View>
          )}
        </View>

        {inquiries.length === 0 ? (
          <View className="p-6 bg-slate-900 border border-slate-800 rounded-2xl items-center text-center">
            <Text className="text-2xl mb-1">💬</Text>
            <Text className="text-sm font-bold text-white mb-0.5">No Inquiries Sent Yet</Text>
            <Text className="text-xs text-slate-400 max-w-md">
              Have questions about noise levels, dual monitors, or WiFi speeds? Ask directly on any space detail page to get an instant AI grounded reply.
            </Text>
          </View>
        ) : (
          <View className="space-y-3">
            {inquiries.map((inq: any) => (
              <View key={inq.id} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl floating-interactive">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs font-bold text-indigo-400">Space #{inq.space_id} Inquiry</Text>
                  <Text className="text-[10px] text-slate-500">{new Date(inq.created_at).toLocaleDateString()}</Text>
                </View>
                <Text className="text-xs font-semibold text-white mb-2">Q: {inq.question}</Text>
                {inq.ai_response && (
                  <View className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl mb-2">
                    <Text className="text-[10px] font-bold text-indigo-300 mb-0.5">🤖 AI Instant Answer:</Text>
                    <Text className="text-xs text-slate-300 leading-relaxed">{inq.ai_response}</Text>
                  </View>
                )}
                {inq.response && (
                  <View className="p-3 bg-emerald-950/30 border border-emerald-500/20 rounded-xl">
                    <Text className="text-[10px] font-bold text-emerald-400 mb-0.5">👤 Host Response:</Text>
                    <Text className="text-xs text-slate-300 leading-relaxed">{inq.response}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};
