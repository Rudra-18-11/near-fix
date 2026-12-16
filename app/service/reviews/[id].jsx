import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { FilterChip } from '../../../components/FilterChip';
import { Loader } from '../../../components/Loader';
import { RatingBreakdown } from '../../../components/RatingBreakdown';
import { ReviewItem } from '../../../components/ReviewItem';
import { ListSkeleton } from '../../../components/Skeleton';
import { COLORS, SPACING } from '../../../constants/theme';
import { getReviews } from '../../../services/serviceCatalog';

const RATING_FILTERS = [
  { id: null, label: 'All' },
  { id: 5, label: '5 ★' },
  { id: 4, label: '4 ★' },
  { id: 3, label: '3 ★' },
  { id: 2, label: '2 ★' },
  { id: 1, label: '1 ★' },
];

const PAGE_SIZE = 6;

export default function ServiceReviewsScreen() {
  const params = useLocalSearchParams();
  const serviceId = Array.isArray(params.id) ? params.id[0] : params.id;
  const requestIdRef = useRef(0);

  const [ratingFilter, setRatingFilter] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const requestId = ++requestIdRef.current;

    (async () => {
      try {
        const res = await getReviews(serviceId, {
          page: 1,
          pageSize: PAGE_SIZE,
          ratingFilter,
          signal: controller.signal,
        });
        if (!active || requestId !== requestIdRef.current) return;

        setReviews(res.items);
        setSummary({
          averageRating: res.averageRating,
          totalReviews: res.totalReviews,
          ratingBreakdown: res.ratingBreakdown,
        });
        setPage(res.page);
        setTotalPages(res.totalPages);
        setError(null);
      } catch (err) {
        if (!active || requestId !== requestIdRef.current || err?.isCanceled) return;
        setError(err?.message || 'Unable to load reviews.');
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
  }, [ratingFilter, refreshTick, serviceId]);

  const handleLoadMore = useCallback(async () => {
    if (isLoading || isRefreshing || isLoadingMore || page >= totalPages) {
      return;
    }

    const requestId = requestIdRef.current;
    setIsLoadingMore(true);

    try {
      const res = await getReviews(serviceId, {
        page: page + 1,
        pageSize: PAGE_SIZE,
        ratingFilter,
      });
      if (requestId !== requestIdRef.current) return;

      setReviews((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const nextItems = res.items.filter((item) => !seen.has(item.id));
        return [...prev, ...nextItems];
      });
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch {
      // Preserve loaded reviews on pagination failure
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [
    isLoading,
    isLoadingMore,
    isRefreshing,
    page,
    ratingFilter,
    serviceId,
    totalPages,
  ]);

  const handleSelectRating = useCallback(
    (nextRating) => {
      if (nextRating === ratingFilter) return;
      setIsLoading(true);
      setError(null);
      setRatingFilter(nextRating);
    },
    [ratingFilter],
  );

  const renderReview = useCallback(({ item }) => <ReviewItem review={item} />, []);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {RATING_FILTERS.map((item) => (
            <FilterChip
              key={String(item.id ?? 'all')}
              label={item.label}
              selected={ratingFilter === item.id}
              onPress={() => handleSelectRating(item.id)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.pad}>
          <ListSkeleton count={4} />
        </View>
      ) : error ? (
        <View style={styles.pad}>
          <ErrorState
            message={error}
            onRetry={() => {
              setIsLoading(true);
              setError(null);
              setRefreshTick((t) => t + 1);
            }}
          />
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item.id}
          renderItem={renderReview}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                setRefreshTick((t) => t + 1);
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <RatingBreakdown
                averageRating={summary.averageRating}
                totalReviews={summary.totalReviews}
                breakdown={summary.ratingBreakdown}
              />
            </View>
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <Loader size="small" />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="star-outline"
              title="No matching reviews"
              subtitle={
                ratingFilter
                  ? `No ${ratingFilter}-star reviews for this service yet.`
                  : 'Customer reviews will appear here after completed bookings.'
              }
              actionLabel={ratingFilter ? 'Show All Reviews' : 'Back to Service'}
              onActionPress={() => {
                if (ratingFilter) {
                  handleSelectRating(null);
                } else {
                  router.back();
                }
              }}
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
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  pad: {
    flex: 1,
    padding: SPACING.lg,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  headerBlock: {
    marginBottom: SPACING.lg,
  },
  sep: {
    height: SPACING.md,
  },
  footerLoader: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
});
