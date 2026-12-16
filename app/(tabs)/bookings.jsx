import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookingCard } from '../../components/BookingCard';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { Loader } from '../../components/Loader';
import { SearchHeader } from '../../components/SearchHeader';
import { ListSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';
import { useDebounce } from '../../hooks/useDebounce';
import { bookingService } from '../../services/bookingService';

const SAFE_EDGES = ['top'];
const PAGE_SIZE = 8;

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const EMPTY_CONFIG = {
  all: {
    icon: 'calendar-outline',
    title: 'No bookings yet',
    subtitle: 'Book a trusted professional for plumbing, AC care, cleaning, and more.',
    actionLabel: 'Book a service',
  },
  upcoming: {
    icon: 'time-outline',
    title: 'No upcoming bookings',
    subtitle: 'Schedule your next home service in just a few taps.',
    actionLabel: 'Book a service',
  },
  completed: {
    icon: 'checkmark-done-circle-outline',
    title: 'No completed bookings yet',
    subtitle: 'Completed services will appear here for easy rebooking and invoices.',
    actionLabel: 'Explore services',
  },
  cancelled: {
    icon: 'close-circle-outline',
    title: 'No cancelled bookings',
    subtitle: 'You have not cancelled any bookings.',
    actionLabel: 'Explore services',
  },
};

export default function BookingsScreen() {
  const {
    cancelBooking,
    submitBookingReview,
    startRebookDraft,
    refreshBookings,
  } = useBooking();

  const requestIdRef = useRef(0);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 300);

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const [rateTarget, setRateTarget] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [rebookingId, setRebookingId] = useState(null);

  const fetchFirstPage = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestIdRef.current;
    try {
      const res = await bookingService.getBookings({
        status: statusFilter,
        page: 1,
        pageSize: PAGE_SIZE,
        query: debouncedQuery,
      });

      if (requestId !== requestIdRef.current) return;

      setItems(res.items || []);
      setPage(res.page || 1);
      setTotalPages(res.totalPages || 1);
      setTotalItems(res.totalItems || 0);
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      if (!silent || items.length === 0) {
        setError(err?.message || 'Unable to load bookings right now.');
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [debouncedQuery, items.length, statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const requestId = ++requestIdRef.current;

    (async () => {
      try {
        const res = await bookingService.getBookings({
          status: statusFilter,
          page: 1,
          pageSize: PAGE_SIZE,
          query: debouncedQuery,
          signal: controller.signal,
        });

        if (!active || requestId !== requestIdRef.current) return;

        setItems(res.items || []);
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
        setTotalItems(res.totalItems || 0);
        setError(null);
      } catch (err) {
        if (!active || requestId !== requestIdRef.current || err?.isCanceled) return;
        setError(err?.message || 'Unable to load bookings right now.');
      } finally {
        if (active && requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, statusFilter]);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      let active = true;
      const requestId = ++requestIdRef.current;

      (async () => {
        try {
          const res = await bookingService.getBookings({
            status: statusFilter,
            page: 1,
            pageSize: PAGE_SIZE,
            query: debouncedQuery,
            signal: controller.signal,
          });
          if (!active || requestId !== requestIdRef.current) return;
          setItems(res.items || []);
          setPage(res.page || 1);
          setTotalPages(res.totalPages || 1);
          setTotalItems(res.totalItems || 0);
          setError(null);
        } catch {
          // Silent background sync on focus
        } finally {
          if (active && requestId === requestIdRef.current) {
            setIsLoading(false);
          }
        }
      })();

      return () => {
        active = false;
        controller.abort();
      };
    }, [debouncedQuery, statusFilter]),
  );

  const handleSelectFilter = useCallback((nextKey) => {
    if (nextKey === statusFilter) return;
    setError(null);
    setIsLoading(true);
    setStatusFilter(nextKey);
  }, [statusFilter]);

  const handleSearchChange = useCallback((text) => {
    setError(null);
    setIsLoading(true);
    setSearchQuery(text);
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchFirstPage();
    refreshBookings().catch(() => {});
  }, [fetchFirstPage, refreshBookings]);

  const handleRetry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    fetchFirstPage();
  }, [fetchFirstPage]);

  const handleLoadMore = useCallback(async () => {
    if (isLoading || isRefreshing || isLoadingMore || page >= totalPages) {
      return;
    }

    const nextPage = page + 1;
    const requestId = requestIdRef.current;
    setIsLoadingMore(true);

    try {
      const res = await bookingService.getBookings({
        status: statusFilter,
        page: nextPage,
        pageSize: PAGE_SIZE,
        query: debouncedQuery,
      });

      if (requestId !== requestIdRef.current) return;

      setItems((prev) => {
        const seen = new Set(prev.map((b) => b.id));
        const nextItems = (res.items || []).filter((b) => !seen.has(b.id));
        return [...prev, ...nextItems];
      });
      setPage(res.page || nextPage);
      setTotalPages(res.totalPages || totalPages);
      setTotalItems(res.totalItems ?? totalItems);
    } catch {
      // Keep loaded bookings visible if next page fails
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [
    debouncedQuery,
    isLoading,
    isLoadingMore,
    isRefreshing,
    page,
    statusFilter,
    totalItems,
    totalPages,
  ]);

  const handleOpenBooking = useCallback((booking) => {
    router.push(`/booking/${booking.id}`);
  }, []);

  const handleRebook = useCallback(
    async (booking) => {
      if (rebookingId) return;
      setRebookingId(booking.id);
      try {
        await startRebookDraft(booking.id);
        router.push('/booking/schedule');
      } catch (err) {
        Alert.alert(
          'Unable to rebook',
          err?.message || 'Could not prepare this booking. Please try again.',
        );
      } finally {
        setRebookingId(null);
      }
    },
    [rebookingId, startRebookDraft],
  );

  const handleOpenRate = useCallback((booking) => {
    setRateTarget(booking);
    setRatingValue(5);
    setRatingComment('');
  }, []);

  const handleSubmitRate = useCallback(async () => {
    if (!rateTarget || isSubmittingReview) return;
    setIsSubmittingReview(true);
    const targetId = rateTarget.id;
    try {
      const review = await submitBookingReview(
        targetId,
        ratingValue,
        ratingComment.trim() || 'Great service experience!',
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? { ...item, reviewSubmitted: true, userReview: review }
            : item,
        ),
      );
      setRateTarget(null);
    } catch (err) {
      Alert.alert(
        'Review failed',
        err?.message || 'Could not submit your rating right now.',
      );
    } finally {
      setIsSubmittingReview(false);
    }
  }, [isSubmittingReview, rateTarget, ratingComment, ratingValue, submitBookingReview]);

  const handleConfirmCancel = useCallback(async () => {
    if (!cancelTarget || isCancelling) return;
    setIsCancelling(true);
    try {
      const updated = await cancelBooking(cancelTarget.id);
      setCancelTarget(null);
      setItems((prev) => {
        if (statusFilter === 'upcoming') {
          return prev.filter((item) => item.id !== updated.id);
        }
        return prev.map((item) => (item.id === updated.id ? updated : item));
      });
      fetchFirstPage({ silent: true });
    } catch (err) {
      setCancelTarget(null);
      Alert.alert(
        'Cancellation failed',
        err?.message || 'Could not cancel this booking.',
      );
    } finally {
      setIsCancelling(false);
    }
  }, [cancelBooking, cancelTarget, fetchFirstPage, isCancelling, statusFilter]);

  const handleClearFilters = useCallback(() => {
    setError(null);
    setIsLoading(true);
    setSearchQuery('');
    setStatusFilter('all');
  }, []);

  const emptyMeta = useMemo(() => {
    if (debouncedQuery.trim()) {
      return {
        icon: 'search-outline',
        title: 'No matching bookings',
        subtitle: `No bookings matched "${debouncedQuery.trim()}". Try a different service name or booking ID.`,
        actionLabel: 'Clear filters',
        onAction: handleClearFilters,
      };
    }
    const base = EMPTY_CONFIG[statusFilter] || EMPTY_CONFIG.all;
    return {
      ...base,
      onAction: () => router.push('/(tabs)/explore'),
    };
  }, [debouncedQuery, handleClearFilters, statusFilter]);

  const renderItem = useCallback(
    ({ item }) => (
      <BookingCard
        booking={item}
        onPress={handleOpenBooking}
        onRebook={handleRebook}
        onRate={handleOpenRate}
        onCancel={setCancelTarget}
      />
    ),
    [handleOpenBooking, handleOpenRate, handleRebook],
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Bookings</Text>
          {!isLoading && !error ? (
            <Text style={styles.countText}>
              {totalItems} {totalItems === 1 ? 'booking' : 'bookings'}
            </Text>
          ) : null}
        </View>

        <SearchHeader
          value={searchQuery}
          onChangeText={handleSearchChange}
          placeholder="Search service or booking ID..."
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {FILTER_TABS.map((tab) => (
            <FilterChip
              key={tab.key}
              label={tab.label}
              selected={statusFilter === tab.key}
              onPress={() => handleSelectFilter(tab.key)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <ListSkeleton count={4} />
        </View>
      ) : error ? (
        <ErrorState
          title="Couldn't load bookings"
          message={error}
          onRetry={handleRetry}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={
            items.length === 0 ? styles.emptyContainer : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <Loader />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon={emptyMeta.icon}
              title={emptyMeta.title}
              subtitle={emptyMeta.subtitle}
              actionLabel={emptyMeta.actionLabel}
              onAction={emptyMeta.onAction}
            />
          }
        />
      )}

      <ConfirmDialog
        visible={Boolean(cancelTarget)}
        title="Cancel this booking?"
        message={
          cancelTarget
            ? `Are you sure you want to cancel ${cancelTarget.serviceName} (#${cancelTarget.id})?`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        destructive
        loading={isCancelling}
        onCancel={() => {
          if (!isCancelling) setCancelTarget(null);
        }}
        onConfirm={handleConfirmCancel}
      />

      <Modal
        visible={Boolean(rateTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSubmittingReview) setRateTarget(null);
        }}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.rateCard}>
            <Text style={styles.rateTitle}>Rate your experience</Text>
            {rateTarget ? (
              <Text style={styles.rateSub} numberOfLines={2}>
                {rateTarget.serviceName} (#{rateTarget.id})
              </Text>
            ) : null}

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRatingValue(star)}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate ${star} out of 5 stars`}
                  style={styles.starBtn}>
                  <Ionicons
                    name={star <= ratingValue ? 'star' : 'star-outline'}
                    size={28}
                    color={
                      star <= ratingValue ? COLORS.warning : COLORS.inkMuted
                    }
                  />
                </Pressable>
              ))}
            </View>

            <TextInput
              value={ratingComment}
              onChangeText={setRatingComment}
              placeholder="Share feedback about the professional and service..."
              placeholderTextColor={COLORS.inkMuted}
              multiline
              numberOfLines={3}
              style={styles.rateInput}
              textAlignVertical="top"
            />

            <View style={styles.rateActions}>
              <Button
                label="Close"
                variant="secondary"
                disabled={isSubmittingReview}
                onPress={() => setRateTarget(null)}
                style={styles.rateBtn}
              />
              <Button
                label="Submit rating"
                loading={isSubmittingReview}
                disabled={isSubmittingReview}
                onPress={handleSubmitRate}
                style={styles.rateBtn}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.ink,
  },
  countText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingRight: SPACING.md,
  },
  skeletonWrap: {
    flex: 1,
    padding: SPACING.lg,
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  footerLoader: {
    paddingVertical: SPACING.lg,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  rateCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    gap: SPACING.md,
    ...SHADOWS.lg,
  },
  rateTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  rateSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  starBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateInput: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    ...TYPOGRAPHY.body,
    color: COLORS.ink,
  },
  rateActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  rateBtn: {
    flex: 1,
  },
});
