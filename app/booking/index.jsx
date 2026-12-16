import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { DetailSkeleton } from '../../components/Skeleton';
import { COLORS, SPACING } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import { useLocation } from '../../hooks/useLocation';
import {
  getProfessionalsForService,
  getServiceById,
} from '../../services/serviceCatalog';

export default function BookingEntryScreen() {
  const params = useLocalSearchParams();
  const serviceId = Array.isArray(params.serviceId)
    ? params.serviceId[0]
    : params.serviceId;
  const pricingOptionId = Array.isArray(params.pricingOptionId)
    ? params.pricingOptionId[0]
    : params.pricingOptionId;
  const professionalId = Array.isArray(params.professionalId)
    ? params.professionalId[0]
    : params.professionalId;

  const { initBookingDraft } = useBooking();
  const { location } = useLocation();
  const lat = location?.coordinates?.latitude;
  const lng = location?.coordinates?.longitude;

  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    let active = true;
    if (hasNavigatedRef.current) {
      return undefined;
    }

    (async () => {
      if (!serviceId) {
        if (active) setNotFound(true);
        return;
      }

      try {
        const service = await getServiceById(serviceId);
        if (!active) return;
        if (!service) {
          setNotFound(true);
          return;
        }

        const pricingOption =
          service.pricingOptions?.find((p) => p.id === pricingOptionId) ||
          service.pricingOptions?.[0] ||
          null;

        let preselectedPro = null;
        if (professionalId) {
          const pros = await getProfessionalsForService(serviceId, { lat, lng });
          if (!active) return;
          preselectedPro = pros.find((p) => p.id === professionalId) || null;
        }

        initBookingDraft({
          service,
          pricingOption,
          professional: preselectedPro,
        });

        if (hasNavigatedRef.current) return;
        hasNavigatedRef.current = true;
        if (preselectedPro) {
          router.replace({
            pathname: '/booking/schedule',
            params: { skippedPro: 'true' },
          });
        } else {
          router.replace('/booking/professional');
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Unable to start booking flow.');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [
    initBookingDraft,
    lat,
    lng,
    pricingOptionId,
    professionalId,
    retryTick,
    serviceId,
  ]);

  if (notFound) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="alert-circle-outline"
          title="Service not selected"
          subtitle="Pick a home service before scheduling a booking."
          actionLabel="Explore Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorState
          message={error}
          onRetry={() => {
            setError(null);
            setRetryTick((t) => t + 1);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.pad}>
        <DetailSkeleton />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
});
