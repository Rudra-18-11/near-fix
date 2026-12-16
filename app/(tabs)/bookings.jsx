import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookingCard } from '../../components/BookingCard';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ListSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import { BOOKING_STATUS } from '../../services/bookingService';

const PAST_STATUSES = new Set([
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.CANCELLED,
  'completed',
  'cancelled',
]);

export default function BookingsScreen() {
  const { bookings, isLoadingBookings, refreshBookings } = useBooking();
  const [tab, setTab] = useState('upcoming');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadList = useCallback(async () => {
    try {
      await refreshBookings();
      setError('');
    } catch (err) {
      setError(err?.message || 'Unable to load your bookings.');
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshBookings]);

  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [loadList]),
  );

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => !PAST_STATUSES.has(b.status)),
    [bookings],
  );

  const pastBookings = useMemo(
    () => bookings.filter((b) => PAST_STATUSES.has(b.status)),
    [bookings],
  );

  const visibleList = tab === 'upcoming' ? upcomingBookings : pastBookings;

  const renderBooking = useCallback(
    ({ item }) => (
      <BookingCard
        booking={item}
        onPress={(picked) => router.push(`/booking/${picked.id}`)}
      />
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={TYPOGRAPHY.h1}>Bookings</Text>
        <Text style={styles.subtitle}>
          Track live service status, payments, and history
        </Text>
      </View>

      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setTab('upcoming')}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'upcoming' }}
          style={[styles.segBtn, tab === 'upcoming' && styles.segBtnActive]}>
          <Text
            style={[
              styles.segText,
              tab === 'upcoming' && styles.segTextActive,
            ]}>
            Upcoming ({upcomingBookings.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab('past')}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'past' }}
          style={[styles.segBtn, tab === 'past' && styles.segBtnActive]}>
          <Text style={[styles.segText, tab === 'past' && styles.segTextActive]}>
            Past ({pastBookings.length})
          </Text>
        </Pressable>
      </View>

      {isLoadingBookings && bookings.length === 0 ? (
        <View style={styles.pad}>
          <ListSkeleton count={3} />
        </View>
      ) : error && bookings.length === 0 ? (
        <View style={styles.pad}>
          <ErrorState message={error} onRetry={loadList} />
        </View>
      ) : (
        <FlatList
          data={visibleList}
          keyExtractor={(item) => item.id}
          renderItem={renderBooking}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                loadList();
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={
                tab === 'upcoming' ? 'calendar-outline' : 'receipt-outline'
              }
              title={
                tab === 'upcoming'
                  ? 'No upcoming bookings'
                  : 'No past bookings yet'
              }
              subtitle={
                tab === 'upcoming'
                  ? 'Need a plumber, electrician, or AC service? Schedule one in minutes.'
                  : 'Completed and cancelled service bookings will show up here.'
              }
              actionLabel={tab === 'upcoming' ? 'Book a service' : undefined}
              onActionPress={
                tab === 'upcoming'
                  ? () => router.push('/(tabs)/explore')
                  : undefined
              }
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: 2,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    padding: 4,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.borderLight,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.surface,
  },
  segText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  segTextActive: {
    color: COLORS.primary,
  },
  pad: {
    flex: 1,
    padding: SPACING.lg,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  sep: {
    height: SPACING.md,
  },
});
