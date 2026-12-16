import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookingFlowHeader } from '../../components/BookingFlowHeader';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Loader } from '../../components/Loader';
import { PaymentMethodItem } from '../../components/PaymentMethodItem';
import { DetailSkeleton } from '../../components/Skeleton';
import { StepIndicator } from '../../components/StepIndicator';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { PAYMENT_METHODS } from '../../data/paymentMethods';
import { useBooking } from '../../hooks/useBooking';
import {
  getBookingById,
  updateBookingAfterPayment,
} from '../../services/bookingService';
import { initiatePayment } from '../../services/paymentService';
import { formatCurrency } from '../../utils/formatters';

export default function PaymentScreen() {
  const params = useLocalSearchParams();
  const routeBookingId = Array.isArray(params.bookingId)
    ? params.bookingId[0]
    : params.bookingId;

  const { draft, updateDraft, resetDraft, upsertBookingState } = useBooking();
  const bookingId = routeBookingId || draft.activeBookingId;

  const isPayingRef = useRef(false);

  const [booking, setBooking] = useState(null);
  const [isLoadingBooking, setIsLoadingBooking] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryLoadTick, setRetryLoadTick] = useState(0);

  const [selectedMethod, setSelectedMethod] = useState(
    draft.paymentMethod || 'upi',
  );
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    if (!bookingId) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    (async () => {
      try {
        const fetched = await getBookingById(bookingId, {
          signal: controller.signal,
        });
        if (!active) return;
        setBooking(fetched);
        if (fetched?.paymentMethod) {
          setSelectedMethod(fetched.paymentMethod);
        }
        setLoadError('');
      } catch (err) {
        if (!active || err?.isCanceled) return;
        setLoadError(err?.message || 'Unable to load booking payment details.');
      } finally {
        if (active) setIsLoadingBooking(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [bookingId, retryLoadTick]);

  const activeMethodObj =
    PAYMENT_METHODS.find((m) => m.id === selectedMethod) || PAYMENT_METHODS[0];
  const payableAmount = booking?.pricing?.total ?? 0;

  const handlePayAndConfirm = useCallback(async () => {
    if (isPayingRef.current || !booking) return;

    isPayingRef.current = true;
    setIsProcessing(true);
    setPaymentError('');

    try {
      if (activeMethodObj.isPayAfterService) {
        const updated = await updateBookingAfterPayment(booking.id, {
          paymentStatus: 'PAY_AT_SERVICE',
          paymentMethod: activeMethodObj.id,
          transactionId: `COD_${Date.now().toString(36).toUpperCase()}`,
        });
        upsertBookingState(updated);
        resetDraft();
        router.replace({
          pathname: '/booking/success',
          params: { bookingId: booking.id },
        });
        return;
      }

      const result = await initiatePayment({
        bookingId: booking.id,
        method: activeMethodObj.id,
        amount: payableAmount,
        forceFail: simulateFailure,
      });

      if (result.status === 'FAILED') {
        const updatedFailed = await updateBookingAfterPayment(booking.id, {
          paymentStatus: 'FAILED',
          paymentMethod: activeMethodObj.id,
        });
        upsertBookingState(updatedFailed);
        setBooking(updatedFailed);
        setPaymentError(
          result.message ||
            'Payment could not be completed. Your booking is saved as Pending Payment.',
        );
        return;
      }

      const updatedPaid = await updateBookingAfterPayment(booking.id, {
        paymentStatus: 'PAID',
        paymentMethod: activeMethodObj.id,
        transactionId: result.transactionId,
      });
      upsertBookingState(updatedPaid);
      resetDraft();
      router.replace({
        pathname: '/booking/success',
        params: {
          bookingId: booking.id,
          transactionId: result.transactionId || '',
        },
      });
    } catch (err) {
      setPaymentError(err?.message || 'Payment error. Please try again.');
    } finally {
      isPayingRef.current = false;
      setIsProcessing(false);
    }
  }, [
    activeMethodObj,
    booking,
    payableAmount,
    resetDraft,
    simulateFailure,
    upsertBookingState,
  ]);

  if (!bookingId) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="card-outline"
          title="No booking found for payment"
          subtitle="Create a booking first to proceed with payment."
          actionLabel="Explore Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  if (isLoadingBooking) {
    return (
      <View style={styles.root}>
        <BookingFlowHeader title="Payment Options" />
        <StepIndicator currentStep={5} />
        <View style={styles.pad}>
          <DetailSkeleton />
        </View>
      </View>
    );
  }

  if (loadError || !booking) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorState
          message={loadError || 'Booking record could not be loaded.'}
          onRetry={() => {
            setIsLoadingBooking(true);
            setRetryLoadTick((t) => t + 1);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <BookingFlowHeader title="Payment Options" />
      <StepIndicator currentStep={5} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>Amount Payable</Text>
          <Text style={styles.amountVal}>{formatCurrency(payableAmount)}</Text>
          <Text style={styles.bookingRef}>
            Booking #{booking.id} • {booking.serviceName}
          </Text>
        </View>

        {paymentError ? (
          <View style={styles.failBanner}>
            <View style={styles.failHeader}>
              <Ionicons name="close-circle" size={22} color={COLORS.danger} />
              <Text style={styles.failTitle}>Payment Failed (Pending Payment)</Text>
            </View>
            <Text style={styles.failMsg}>{paymentError}</Text>
            <View style={styles.failActions}>
              <Button
                title="Retry Payment"
                onPress={handlePayAndConfirm}
                style={styles.failBtn}
              />
              <Button
                title="Switch to Cash"
                variant="outline"
                onPress={() => {
                  setSelectedMethod('cash');
                  setPaymentError('');
                }}
                style={styles.failBtn}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={TYPOGRAPHY.h3}>Choose Payment Method</Text>
          <View style={styles.methodList}>
            {PAYMENT_METHODS.map((method) => (
              <PaymentMethodItem
                key={method.id}
                method={method}
                selected={selectedMethod === method.id}
                onSelect={(picked) => {
                  setSelectedMethod(picked.id);
                  updateDraft({ paymentMethod: picked.id });
                  setPaymentError('');
                }}
              />
            ))}
          </View>
        </View>

        {!activeMethodObj.isPayAfterService ? (
          <View style={styles.testToggleCard}>
            <View style={styles.testToggleText}>
              <Text style={TYPOGRAPHY.bodySemi}>Simulate payment failure</Text>
              <Text style={styles.testToggleSub}>
                Demo toggle to test failed payment & Pending Payment retry
              </Text>
            </View>
            <Switch
              value={simulateFailure}
              onValueChange={setSimulateFailure}
              trackColor={{ false: COLORS.border, true: COLORS.danger }}
              accessibilityLabel="Simulate payment failure for testing"
            />
          </View>
        ) : null}

        {isProcessing ? (
          <View style={styles.processingBox}>
            <Loader
              label={`Processing ${activeMethodObj.label} payment... Please wait`}
            />
          </View>
        ) : null}
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <Button
          title={
            activeMethodObj.isPayAfterService
              ? 'Confirm Booking (Pay After Service)'
              : `Pay ${formatCurrency(payableAmount)} & Confirm`
          }
          loading={isProcessing}
          disabled={isProcessing}
          onPress={handlePayAndConfirm}
        />
      </SafeAreaView>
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
  pad: {
    padding: SPACING.lg,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  amountCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.primaryMuted,
  },
  amountLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primaryDark,
  },
  amountVal: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
  },
  bookingRef: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    textAlign: 'center',
  },
  failBanner: {
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  failHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  failTitle: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.danger,
  },
  failMsg: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
    lineHeight: 18,
  },
  failActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  failBtn: {
    flex: 1,
  },
  section: {
    gap: SPACING.md,
  },
  methodList: {
    gap: SPACING.sm,
  },
  testToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  testToggleText: {
    flex: 1,
    gap: 2,
  },
  testToggleSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  processingBox: {
    paddingVertical: SPACING.md,
  },
  bottomBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
