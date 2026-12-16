import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { PriceBreakdown } from '../../components/PriceBreakdown';
import { DetailSkeleton } from '../../components/Skeleton';
import { StatusBadge } from '../../components/StatusBadge';
import { StatusTimeline } from '../../components/StatusTimeline';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import {
  BOOKING_STATUS,
  getBookingById,
} from '../../services/bookingService';

const NON_CANCELLABLE_STATUSES = new Set([
  BOOKING_STATUS.IN_PROGRESS,
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.CANCELLED,
  'in_progress',
  'completed',
  'cancelled',
]);

export default function BookingStatusScreen() {
  const params = useLocalSearchParams();
  const bookingId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { upsertBookingState, cancelBooking, submitBookingReview } = useBooking();
  const pollTimerRef = useRef(null);

  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [cancelDialogVisible, setCancelDialogVisible] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const activeBookingId = booking?.id;
  const screenOptions = useMemo(
    () => ({ title: activeBookingId ? `Booking #${activeBookingId}` : 'Track Booking' }),
    [activeBookingId],
  );

  const fetchLatest = useCallback(
    async (signal) => {
      if (!bookingId) return;
      try {
        const data = await getBookingById(bookingId, { signal });
        setBooking(data);
        if (data) upsertBookingState(data);
        setError('');
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || 'Unable to load booking status.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [bookingId, upsertBookingState],
  );

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      fetchLatest(controller.signal);
      pollTimerRef.current = setInterval(() => {
        fetchLatest(controller.signal);
      }, 10000);

      return () => {
        controller.abort();
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
      };
    }, [fetchLatest]),
  );

  const handleConfirmCancel = async () => {
    if (!booking) return;
    setIsCancelling(true);
    try {
      const updated = await cancelBooking(booking.id);
      setBooking(updated);
      setCancelDialogVisible(false);
    } catch (err) {
      Alert.alert('Cannot Cancel', err?.message || 'Please try again.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!booking || isSubmittingReview) return;
    setIsSubmittingReview(true);
    try {
      const review = await submitBookingReview(
        booking.id,
        rating,
        comment.trim() || 'Great service, punctual and neat work.',
      );
      setBooking((prev) =>
        prev ? { ...prev, reviewSubmitted: true, userReview: review } : prev,
      );
    } catch (err) {
      Alert.alert('Review Error', err?.message || 'Unable to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.pad}>
          <DetailSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  if (error && !booking) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorState
          message={error}
          onRetry={() => {
            setIsLoading(true);
            fetchLatest();
          }}
        />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="receipt-outline"
          title="Booking not found"
          subtitle="We could not locate that booking in your account."
          actionLabel="View All Bookings"
          onActionPress={() => router.replace('/(tabs)/bookings')}
        />
      </SafeAreaView>
    );
  }

  const pro = booking.professional || booking.pro;
  const avatarBg =
    COLORS[pro?.avatarColorKey] || pro?.avatarColor || COLORS.primary;
  const canCancel = !NON_CANCELLABLE_STATUSES.has(booking.status);
  const isCompleted =
    booking.status === BOOKING_STATUS.COMPLETED || booking.status === 'completed';
  const isPendingPayment = booking?.status === BOOKING_STATUS.PENDING_PAYMENT;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={screenOptions} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              fetchLatest();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }>
        {/* Status Summary Banner */}
        <View style={styles.card}>
          <View style={styles.statusHeader}>
            <StatusBadge status={booking.status} />
            <Text style={styles.slotTag}>
              {booking.dateLabel || booking.date} • {booking.timeSlot}
            </Text>
          </View>

          <Text style={TYPOGRAPHY.h2}>{booking.serviceName}</Text>
          {booking.pricingOptionLabel ? (
            <Text style={styles.secondary}>{booking.pricingOptionLabel}</Text>
          ) : null}

          {booking.startOtp &&
          booking.status !== BOOKING_STATUS.CANCELLED &&
          booking.status !== BOOKING_STATUS.COMPLETED &&
          !isPendingPayment ? (
            <View style={styles.otpStrip}>
              <View>
                <Text style={styles.otpLabel}>Start Service OTP</Text>
                <Text style={styles.otpHint}>
                  Share when your professional arrives
                </Text>
              </View>
              <Text style={styles.otpVal}>{booking.startOtp}</Text>
            </View>
          ) : null}
        </View>

        {isPendingPayment ? (
          <View style={styles.paymentWarning}>
            <Text style={styles.warningTitle}>Payment Pending</Text>
            <Text style={styles.warningText}>
              Complete payment to confirm your slot and dispatch a professional.
            </Text>
            <Button
              title="Complete Payment"
              onPress={() =>
                router.push({
                  pathname: '/booking/payment',
                  params: { bookingId: booking.id },
                })
              }
            />
          </View>
        ) : null}

        {/* Status Timeline */}
        <View style={styles.card}>
          <View style={styles.timelineHeader}>
            <Text style={TYPOGRAPHY.h3}>Live Booking Status</Text>
            <Text style={styles.autoSync}>Auto-updates every 10s</Text>
          </View>
          <StatusTimeline
            timeline={booking.timeline || []}
            currentStatus={booking.status}
          />
        </View>

        {/* Professional Card */}
        {pro ? (
          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Assigned Professional</Text>
            <View style={styles.proRow}>
              <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
                <Text style={styles.avatarText}>
                  {pro.avatarInitials || 'NF'}
                </Text>
              </View>
              <View style={styles.proInfo}>
                <View style={styles.proNameRow}>
                  <Text style={TYPOGRAPHY.bodySemi} numberOfLines={1}>
                    {pro.name}
                  </Text>
                  {pro.isVerified ? <VerifiedBadge compact /> : null}
                </View>
                <Text style={styles.secondary}>
                  {pro.primarySkill} • ★ {pro.rating}
                </Text>
              </View>
            </View>

            <View style={styles.contactRow}>
              <Button
                title="Call Pro"
                variant="outline"
                onPress={() =>
                  Alert.alert(
                    `Call ${pro.name}`,
                    'Calling via NearFix masked privacy number (+91-80-4000-XXXX).',
                  )
                }
                icon={<Ionicons name="call-outline" size={16} color={COLORS.primary} />}
                style={styles.contactBtn}
              />
              <Button
                title="Chat"
                variant="outline"
                onPress={() =>
                  Alert.alert(
                    `Chat with ${pro.name}`,
                    'In-app chat messaging is available while your booking is active.',
                  )
                }
                icon={
                  <Ionicons
                    name="chatbubble-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                }
                style={styles.contactBtn}
              />
            </View>
          </View>
        ) : null}

        {/* Address & Notes */}
        {booking.address ? (
          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Service Address</Text>
            <Text style={TYPOGRAPHY.bodySemi}>
              {booking.address.label} — {booking.address.line1}
            </Text>
            <Text style={styles.secondary}>
              {booking.address.line2}, {booking.address.city} -{' '}
              {booking.address.pincode}
            </Text>
            {booking.notes ? (
              <Text style={styles.notes}>Notes: {booking.notes}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Payment Summary */}
        <PriceBreakdown
          serviceCharge={booking.pricing?.serviceCharge}
          visitFee={booking.pricing?.visitFee}
          gstAmount={booking.pricing?.gstAmount}
          discount={booking.pricing?.discount}
          couponCode={booking.couponCode}
          total={booking.pricing?.total}
        />

        {/* Rate Service Prompt once COMPLETED */}
        {isCompleted ? (
          <View style={styles.card}>
            <Text style={TYPOGRAPHY.h3}>Rate This Service</Text>
            {booking.reviewSubmitted && booking.userReview ? (
              <View style={styles.reviewDoneBox}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={COLORS.success}
                />
                <View style={styles.reviewDoneBody}>
                  <Text style={TYPOGRAPHY.bodySemi}>
                    Thanks for rating {booking.userReview.rating}★!
                  </Text>
                  <Text style={styles.secondary}>
                    {booking.userReview.comment}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.reviewForm}>
                <View style={styles.starRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => setRating(star)}
                      accessibilityRole="button"
                      accessibilityLabel={`Rate ${star} stars`}
                      style={styles.starBtn}>
                      <Ionicons
                        name={star <= rating ? 'star' : 'star-outline'}
                        size={30}
                        color={
                          star <= rating ? COLORS.amber : COLORS.inkMuted
                        }
                      />
                    </Pressable>
                  ))}
                </View>

                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Share how the service went (optional)"
                  placeholderTextColor={COLORS.inkMuted}
                  multiline
                  numberOfLines={3}
                  accessibilityLabel="Review comment"
                  style={styles.reviewInput}
                />

                <Button
                  title="Submit Review"
                  loading={isSubmittingReview}
                  onPress={handleSubmitReview}
                />
              </View>
            )}
          </View>
        ) : null}

        {canCancel ? (
          <Button
            title="Cancel Booking"
            variant="danger"
            onPress={() => setCancelDialogVisible(true)}
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={cancelDialogVisible}
        title="Cancel booking?"
        message="Online payments will be refunded to your original payment method within 3–5 business days."
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Booking"
        confirmVariant="danger"
        loading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelDialogVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  slotTag: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  secondary: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  notes: {
    ...TYPOGRAPHY.caption,
    color: COLORS.info,
  },
  otpStrip: {
    marginTop: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  otpLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primaryDark,
  },
  otpHint: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  otpVal: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    letterSpacing: 3,
  },
  paymentWarning: {
    backgroundColor: COLORS.warningLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  warningTitle: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.warning,
  },
  warningText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  autoSync: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
  },
  proRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.white,
  },
  proInfo: {
    flex: 1,
    gap: 2,
  },
  proNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  contactRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  contactBtn: {
    flex: 1,
  },
  reviewForm: {
    gap: SPACING.md,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  starBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    minHeight: 84,
    textAlignVertical: 'top',
    ...TYPOGRAPHY.body,
    color: COLORS.ink,
  },
  reviewDoneBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  reviewDoneBody: {
    flex: 1,
    gap: 2,
  },
});
