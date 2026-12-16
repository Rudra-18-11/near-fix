import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookingFlowHeader } from '../../components/BookingFlowHeader';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateStrip } from '../../components/DateStrip';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ListSkeleton } from '../../components/Skeleton';
import { StepIndicator } from '../../components/StepIndicator';
import { TimeSlotGrid } from '../../components/TimeSlotGrid';
import { COLORS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { getNext14Days } from '../../data/timeSlots';
import { useBooking } from '../../hooks/useBooking';
import { getAvailableSlots } from '../../services/bookingService';

export default function ScheduleScreen() {
  const { skippedPro, fromSummary } = useLocalSearchParams();
  const navigation = useNavigation();
  const isFlowRoot = skippedPro === 'true';
  const isEditingFromSummary = fromSummary === 'true';

  const { draft, updateDraft, resetDraft } = useBooking();
  const days = useMemo(() => getNext14Days(), []);

  const [selectedDateIso, setSelectedDateIso] = useState(
    draft.date || days[0].iso,
  );
  const [selectedSlot, setSelectedSlot] = useState(
    draft.timeSlotId
      ? { id: draft.timeSlotId, label: draft.timeSlot }
      : null,
  );
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const proId = draft.professional?.id || null;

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

  useEffect(() => {
    if (!isFlowRoot || isEditingFromSummary) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowLeaveConfirm(true);
      return true;
    });
    return () => sub.remove();
  }, [isEditingFromSummary, isFlowRoot]);

  const serviceId = draft.service?.id;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    if (!serviceId) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    (async () => {
      try {
        const result = await getAvailableSlots(proId, selectedDateIso, {
          signal: controller.signal,
        });
        if (!active) return;
        setSlots(result);
        setError(null);
      } catch (err) {
        if (!active || err?.isCanceled) return;
        setError(err?.message || 'Unable to load available time slots.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [proId, retryTick, selectedDateIso, serviceId]);

  const handleSelectDate = (dateItem) => {
    if (dateItem.iso === selectedDateIso) return;
    setIsLoading(true);
    setError(null);
    setSelectedDateIso(dateItem.iso);
    setSelectedSlot(null);
  };

  const handleContinue = () => {
    if (!selectedSlot) return;
    const dateMeta = days.find((d) => d.iso === selectedDateIso);
    updateDraft({
      date: selectedDateIso,
      dateLabel: dateMeta?.displayLabel || selectedDateIso,
      timeSlotId: selectedSlot.id,
      timeSlot: selectedSlot.label,
    });

    if (isEditingFromSummary) {
      router.back();
    } else {
      router.push('/booking/address');
    }
  };

  if (!draft.service) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="calendar-outline"
          title="No active booking draft"
          subtitle="Select a service first to pick your time slot."
          actionLabel="Browse Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <BookingFlowHeader
        title="Choose Date & Time"
        onBack={
          isFlowRoot && !isEditingFromSummary
            ? () => setShowLeaveConfirm(true)
            : () => router.back()
        }
        onClose={() => setShowLeaveConfirm(true)}
      />

      <StepIndicator currentStep={2} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={TYPOGRAPHY.h3}>Select Date</Text>
          <DateStrip
            dates={days}
            selectedIso={selectedDateIso}
            onSelect={handleSelectDate}
          />
        </View>

        <View style={styles.section}>
          <Text style={TYPOGRAPHY.h3}>Available Time Slots</Text>
          {isLoading ? (
            <ListSkeleton count={3} />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => {
                setIsLoading(true);
                setError(null);
                setRetryTick((t) => t + 1);
              }}
            />
          ) : (
            <TimeSlotGrid
              slots={slots}
              selectedSlotId={selectedSlot?.id}
              onSelect={setSelectedSlot}
            />
          )}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <Button
          title={isEditingFromSummary ? 'Save Time Slot' : 'Continue to Address'}
          disabled={!selectedSlot || isLoading}
          onPress={handleContinue}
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
    gap: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  section: {
    gap: SPACING.md,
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
