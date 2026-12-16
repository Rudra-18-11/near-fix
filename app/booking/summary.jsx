import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookingFlowHeader } from '../../components/BookingFlowHeader';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CouponInput } from '../../components/CouponInput';
import { EmptyState } from '../../components/EmptyState';
import { PriceBreakdown } from '../../components/PriceBreakdown';
import { StepIndicator } from '../../components/StepIndicator';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import {
  calculateBookingPricing,
  createBooking,
  validateCoupon,
} from '../../services/bookingService';
import { formatCurrency } from '../../utils/formatters';

export default function BookingSummaryScreen() {
  const navigation = useNavigation();
  const { draft, updateDraft, resetDraft, upsertBookingState } = useBooking();
  const isSubmittingRef = useRef(false);
  const couponReqIdRef = useRef(0);

  const [couponState, setCouponState] = useState({
    code: '',
    valid: false,
    message: '',
    discount: 0,
    gstAmount: undefined,
    total: undefined,
  });

  const [serverPricing, setServerPricing] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [slotUnavailable, setSlotUnavailable] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const servicePrice =
    draft.pricingOption?.price ?? draft.service?.startingPrice ?? 0;
  const visitFee = draft.professional?.visitCharge ?? 0;

  useEffect(() => {
    const initialCode = String(draft.couponCode || '').trim();
    if (!initialCode) return undefined;
    let active = true;
    const reqId = ++couponReqIdRef.current;

    (async () => {
      try {
        const res = await validateCoupon(initialCode, servicePrice + visitFee);
        if (!active || reqId !== couponReqIdRef.current) return;
        setCouponState({
          code: res.valid ? res.code : '',
          valid: res.valid,
          message: res.message,
          discount: res.discount ?? 0,
          gstAmount: res.gstAmount,
          total: res.total,
        });
      } catch {
        // Ignore initial coupon preview errors
      }
    })();

    return () => {
      active = false;
    };
  }, [draft.couponCode, servicePrice, visitFee]);

  const pricing = useMemo(() => {
    if (serverPricing) return serverPricing;
    const base = calculateBookingPricing({
      servicePrice,
      visitFee,
      couponCode: '',
    });
    if (!couponState.valid) {
      return base;
    }
    const discount = Number(couponState.discount ?? 0);
    const discountedSubtotal = Math.max(0, base.subtotal - discount);
    const gstAmount =
      couponState.gstAmount !== undefined
        ? Number(couponState.gstAmount)
        : Math.round(discountedSubtotal * 0.18);
    const total =
      couponState.total !== undefined
        ? Number(couponState.total)
        : Math.max(0, discountedSubtotal + gstAmount);

    return {
      ...base,
      discount,
      gstAmount,
      total,
      couponCode: couponState.code,
    };
  }, [couponState, serverPricing, servicePrice, visitFee]);

  const handleApplyCoupon = useCallback(
    async (code) => {
      const reqId = ++couponReqIdRef.current;
      const subtotal = servicePrice + visitFee;
      setServerPricing(null);
      try {
        const result = await validateCoupon(code, subtotal);
        if (reqId !== couponReqIdRef.current) return;
        setCouponState({
          code: result.valid ? result.code : '',
          valid: result.valid,
          message: result.message,
          discount: result.discount ?? 0,
          gstAmount: result.gstAmount,
          total: result.total,
        });
        updateDraft({ couponCode: result.valid ? result.code : '' });
      } catch (err) {
        if (reqId !== couponReqIdRef.current) return;
        setCouponState({
          code: '',
          valid: false,
          message: err?.message || 'Unable to validate coupon right now.',
          discount: 0,
          gstAmount: undefined,
          total: undefined,
        });
      }
    },
    [servicePrice, updateDraft, visitFee],
  );

  const handleRemoveCoupon = useCallback(() => {
    couponReqIdRef.current += 1;
    setServerPricing(null);
    setCouponState({
      code: '',
      valid: false,
      message: '',
      discount: 0,
      gstAmount: undefined,
      total: undefined,
    });
    updateDraft({ couponCode: '' });
  }, [updateDraft]);

  const handleConfirmDiscard = useCallback(() => {
    setShowLeaveConfirm(false);
    resetDraft();
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore');
    }
  }, [navigation, resetDraft]);

  const handleConfirmBooking = useCallback(async () => {
    if (isSubmittingRef.current || !draft.service) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');
    setSlotUnavailable(false);

    try {
      const booking = await createBooking({
        serviceId: draft.service.id,
        pricingOptionId: draft.pricingOption?.id,
        professionalId: draft.professional?.id || null,
        date: draft.date,
        dateLabel: draft.dateLabel,
        timeSlotId: draft.timeSlotId,
        timeSlot: draft.timeSlot,
        addressId: draft.address?.id,
        notes: draft.notes,
        paymentMethod: draft.paymentMethod || 'upi',
        couponCode: couponState.valid ? couponState.code : '',
        awaitingPayment: true,
      });

      if (booking?.pricing) {
        setServerPricing(booking.pricing);
      }
      upsertBookingState(booking);
      updateDraft({ activeBookingId: booking.id });
      router.push({
        pathname: '/booking/payment',
        params: { bookingId: booking.id },
      });
    } catch (err) {
      const msg =
        err?.status === 401
          ? 'Your session expired. Sign in again to confirm—your booking draft is saved.'
          : err?.message || 'Unable to confirm booking. Please try again.';
      setSubmitError(msg);
      if (err?.status === 409 || msg.toLowerCase().includes('slot')) {
        setSlotUnavailable(true);
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [couponState.code, couponState.valid, draft, updateDraft, upsertBookingState]);

  if (!draft.service) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="receipt-outline"
          title="No active booking draft"
          subtitle="Start from a service page to review and confirm a booking."
          actionLabel="Browse Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <BookingFlowHeader
        title="Review & Confirm"
        onClose={() => setShowLeaveConfirm(true)}
      />

      <StepIndicator currentStep={4} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {submitError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
            <View style={styles.errorBody}>
              <Text style={styles.errorTitle}>Unable to proceed</Text>
              <Text style={styles.errorText}>{submitError}</Text>
              {slotUnavailable ? (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/booking/schedule',
                      params: { fromSummary: 'true' },
                    })
                  }
                  accessibilityRole="button"
                  style={styles.errorLinkBtn}>
                  <Text style={styles.errorLinkText}>Pick Another Slot</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Service & Package */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={TYPOGRAPHY.h3}>Service Details</Text>
            <View style={styles.pricePill}>
              <Text style={styles.pricePillText}>
                {formatCurrency(servicePrice)}
              </Text>
            </View>
          </View>
          <Text style={styles.primaryLine}>{draft.service.name}</Text>
          {draft.pricingOption ? (
            <Text style={styles.secondaryLine}>
              Package: {draft.pricingOption.label} ({draft.pricingOption.duration})
            </Text>
          ) : null}
        </View>

        {/* Professional */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={TYPOGRAPHY.h3}>Professional</Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/booking/professional',
                  params: { fromSummary: 'true' },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Change professional"
              hitSlop={8}>
              <Text style={styles.changeLink}>Change</Text>
            </Pressable>
          </View>
          {draft.professional ? (
            <>
              <Text style={styles.primaryLine}>{draft.professional.name}</Text>
              <Text style={styles.secondaryLine}>
                {draft.professional.primarySkill} • ★ {draft.professional.rating}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.primaryLine}>Any available professional</Text>
              <Text style={styles.secondaryLine}>
                We will auto-assign the highest-rated verified partner nearby
              </Text>
            </>
          )}
        </View>

        {/* Date & Time */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={TYPOGRAPHY.h3}>Schedule</Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/booking/schedule',
                  params: { fromSummary: 'true' },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Change date or time slot"
              hitSlop={8}>
              <Text style={styles.changeLink}>Change</Text>
            </Pressable>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
            <Text style={styles.primaryLine}>
              {draft.dateLabel || draft.date} at {draft.timeSlot}
            </Text>
          </View>
        </View>

        {/* Address & Notes */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={TYPOGRAPHY.h3}>Service Address</Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/booking/address',
                  params: { fromSummary: 'true' },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Change address"
              hitSlop={8}>
              <Text style={styles.changeLink}>Change</Text>
            </Pressable>
          </View>
          {draft.address ? (
            <>
              <Text style={styles.primaryLine}>
                {draft.address.label} — {draft.address.line1}
              </Text>
              <Text style={styles.secondaryLine}>
                {draft.address.line2}, {draft.address.city} -{' '}
                {draft.address.pincode}
              </Text>
              {draft.notes ? (
                <Text style={styles.noteLine}>Note: {draft.notes}</Text>
              ) : null}
            </>
          ) : null}
        </View>

        {/* Coupon */}
        <CouponInput
          appliedCode={couponState.code}
          message={couponState.message}
          isValid={couponState.valid}
          onApply={handleApplyCoupon}
          onRemove={handleRemoveCoupon}
        />

        {/* Price Breakdown */}
        <PriceBreakdown
          serviceCharge={pricing.serviceCharge}
          visitFee={pricing.visitFee}
          gstAmount={pricing.gstAmount}
          discount={pricing.discount}
          couponCode={pricing.couponCode}
          total={pricing.total}
        />

        {/* Cancellation Policy */}
        <View style={styles.policyBox}>
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={COLORS.info}
          />
          <Text style={styles.policyText}>
            Free cancellation anytime before the professional begins work.
            Online payments are refunded within 3–5 business days.
          </Text>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <View style={styles.totalCol}>
          <Text style={styles.totalLabel}>Total Payable</Text>
          <Text style={styles.totalAmount}>{formatCurrency(pricing.total)}</Text>
        </View>
        <Button
          title="Confirm Booking"
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={handleConfirmBooking}
          style={styles.confirmBtn}
        />
      </SafeAreaView>

      <ConfirmDialog
        visible={showLeaveConfirm}
        title="Discard booking?"
        message="If you leave now, your current booking selections will be cleared."
        confirmLabel="Discard"
        cancelLabel="Stay"
        confirmVariant="danger"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowLeaveConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  headerCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  errorBody: {
    flex: 1,
    gap: 2,
  },
  errorTitle: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
  },
  errorLinkBtn: {
    marginTop: SPACING.xs,
    alignSelf: 'flex-start',
  },
  errorLinkText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  pricePill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  pricePillText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  changeLink: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  primaryLine: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  secondaryLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  noteLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.info,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  policyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    backgroundColor: COLORS.infoLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  policyText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    flex: 1,
    lineHeight: 18,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalCol: {
    gap: 2,
  },
  totalLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  totalAmount: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  confirmBtn: {
    minWidth: 164,
  },
});
