import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  FlatList,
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
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { ProfessionalCard } from '../../components/ProfessionalCard';
import { ListSkeleton } from '../../components/Skeleton';
import { StepIndicator } from '../../components/StepIndicator';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import { useLocation } from '../../hooks/useLocation';
import { getProfessionalsForService } from '../../services/serviceCatalog';

const SORT_CHIPS = [
  { id: 'distance', label: 'Nearest' },
  { id: 'rating', label: 'Top Rated' },
  { id: 'price_asc', label: 'Lowest Price' },
];

export default function SelectProfessionalScreen() {
  const { fromSummary } = useLocalSearchParams();
  const navigation = useNavigation();
  const isEditingFromSummary = fromSummary === 'true';

  const { draft, updateDraft, resetDraft } = useBooking();
  const { location } = useLocation();
  const lat = location?.coordinates?.latitude;
  const lng = location?.coordinates?.longitude;

  const [sortBy, setSortBy] = useState('distance');
  const [pros, setPros] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const [selectedPro, setSelectedPro] = useState(draft.professional);
  const [autoAssign, setAutoAssign] = useState(
    draft.autoAssignPro || !draft.professional,
  );

  const serviceId = draft.service?.id;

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
    if (isEditingFromSummary) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowLeaveConfirm(true);
      return true;
    });
    return () => sub.remove();
  }, [isEditingFromSummary]);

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
        const list = await getProfessionalsForService(serviceId, {
          lat,
          lng,
          sortBy,
          signal: controller.signal,
        });
        if (!active) return;
        setPros(list);
        setError(null);
      } catch (err) {
        if (!active || err?.isCanceled) return;
        setError(err?.message || 'Unable to load nearby professionals.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [lat, lng, retryTick, serviceId, sortBy]);

  const handleSelectAny = () => {
    setAutoAssign(true);
    setSelectedPro(null);
  };

  const handleSelectPro = (pro) => {
    setAutoAssign(false);
    setSelectedPro(pro);
  };

  const handleContinue = () => {
    updateDraft({
      professional: autoAssign ? null : selectedPro,
      autoAssignPro: autoAssign,
    });
    if (isEditingFromSummary) {
      router.back();
    } else {
      router.push('/booking/schedule');
    }
  };

  if (!draft.service) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="calendar-outline"
          title="No active booking draft"
          subtitle="Select a service first to continue booking."
          actionLabel="Browse Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <BookingFlowHeader
        title="Select Professional"
        onBack={
          isEditingFromSummary
            ? () => router.back()
            : () => setShowLeaveConfirm(true)
        }
        onClose={() => setShowLeaveConfirm(true)}
      />

      <StepIndicator currentStep={1} />

      <View style={styles.sortWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {SORT_CHIPS.map((chip) => (
            <FilterChip
              key={chip.id}
              label={chip.label}
              selected={sortBy === chip.id}
              onPress={() => {
                if (chip.id === sortBy) return;
                setIsLoading(true);
                setSortBy(chip.id);
              }}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.pad}>
          <ListSkeleton count={4} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <ErrorState
            message={error}
            onRetry={() => {
              setIsLoading(true);
              setError(null);
              setRetryTick((t) => t + 1);
            }}
          />
        </View>
      ) : (
        <FlatList
          data={pros}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListHeaderComponent={
            <Pressable
              onPress={handleSelectAny}
              accessibilityRole="radio"
              accessibilityState={{ selected: autoAssign }}
              style={({ pressed }) => [
                styles.anyCard,
                autoAssign && styles.anyCardSelected,
                pressed && styles.pressed,
              ]}>
              <View style={styles.anyIcon}>
                <Ionicons name="flash-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.anyBody}>
                <Text style={TYPOGRAPHY.bodySemi}>
                  Any available professional
                </Text>
                <Text style={styles.anySub}>
                  Fastest confirmation with a top-rated verified expert
                </Text>
              </View>
              <Ionicons
                name={autoAssign ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={autoAssign ? COLORS.primary : COLORS.inkMuted}
              />
            </Pressable>
          }
          renderItem={({ item }) => (
            <ProfessionalCard
              pro={item}
              selected={!autoAssign && selectedPro?.id === item.id}
              onPress={() => handleSelectPro(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <EmptyState
                icon="people-outline"
                title="No specific professionals found"
                subtitle="Select 'Any available professional' above and we will assign the nearest partner."
              />
            </View>
          }
        />
      )}

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <Button
          title={isEditingFromSummary ? 'Save Selection' : 'Continue to Schedule'}
          disabled={!autoAssign && !selectedPro}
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
  pad: {
    flex: 1,
    padding: SPACING.lg,
  },
  headerCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortWrap: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  sep: {
    height: SPACING.md,
  },
  anyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  anyCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  anyIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anyBody: {
    flex: 1,
    gap: 2,
  },
  anySub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  emptyWrap: {
    paddingTop: SPACING.md,
  },
  bottomBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pressed: {
    opacity: 0.85,
  },
});
