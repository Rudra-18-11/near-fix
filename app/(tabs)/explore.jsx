import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { FilterSheet } from '../../components/FilterSheet';
import { Loader } from '../../components/Loader';
import { SearchBar } from '../../components/SearchBar';
import { ServiceListItem } from '../../components/ServiceListItem';
import { ListSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { CATEGORIES } from '../../data/categories';
import { useDebounce } from '../../hooks/useDebounce';
import { getServices } from '../../services/serviceCatalog';
import { recentSearchesStorage } from '../../utils/storage';

const PAGE_SIZE = 6;

export default function ExploreScreen() {
  const params = useLocalSearchParams();
  const routeCategoryId = Array.isArray(params.categoryId)
    ? params.categoryId[0]
    : params.categoryId;
  const shouldFocusSearch = params.focusSearch === 'true';

  const inputRef = useRef(null);
  const requestIdRef = useRef(0);

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  const [selectedCategory, setSelectedCategory] = useState(routeCategoryId || 'all');
  const [prevRouteCategory, setPrevRouteCategory] = useState(routeCategoryId || null);
  if ((routeCategoryId || null) !== prevRouteCategory) {
    setPrevRouteCategory(routeCategoryId || null);
    if (routeCategoryId) {
      setSelectedCategory(routeCategoryId);
    }
  }

  const [sortBy, setSortBy] = useState('popularity');
  const [minRating, setMinRating] = useState(0);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  const [services, setServices] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);

  const categoryChips = useMemo(
    () => [{ id: 'all', name: 'All' }, ...CATEGORIES],
    [],
  );

  const activeFilterCount =
    (sortBy !== 'popularity' ? 1 : 0) + (minRating > 0 ? 1 : 0);

  useEffect(() => {
    let active = true;
    recentSearchesStorage.getRecentSearches().then((items) => {
      if (active) setRecentSearches(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (shouldFocusSearch) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [shouldFocusSearch]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const requestId = ++requestIdRef.current;

    (async () => {
      try {
        const result = await getServices({
          categoryId: selectedCategory,
          query: debouncedQuery,
          sortBy,
          minRating,
          page: 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });

        if (!active || requestId !== requestIdRef.current) return;

        setServices(result.items);
        setPage(result.page);
        setTotalPages(result.totalPages);
        setTotalItems(result.totalItems);
        setError(null);

        const trimmed = debouncedQuery.trim();
        if (trimmed.length >= 2) {
          const updated = await recentSearchesStorage.addRecentSearch(trimmed);
          if (active && requestId === requestIdRef.current) {
            setRecentSearches(updated);
          }
        }
      } catch (err) {
        if (!active || requestId !== requestIdRef.current || err?.isCanceled) return;
        setError(err?.message || 'Unable to load services right now.');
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
  }, [debouncedQuery, minRating, refreshTick, selectedCategory, sortBy]);

  const handleLoadMore = useCallback(async () => {
    if (isLoading || isRefreshing || isLoadingMore || page >= totalPages) {
      return;
    }

    const nextPage = page + 1;
    const requestId = requestIdRef.current;
    setIsLoadingMore(true);

    try {
      const result = await getServices({
        categoryId: selectedCategory,
        query: debouncedQuery,
        sortBy,
        minRating,
        page: nextPage,
        pageSize: PAGE_SIZE,
      });

      if (requestId !== requestIdRef.current) return;

      setServices((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const nextItems = result.items.filter((item) => !seen.has(item.id));
        return [...prev, ...nextItems];
      });
      setPage(result.page);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
    } catch {
      // Keep already-loaded results visible if a pagination page fails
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
    minRating,
    page,
    selectedCategory,
    sortBy,
    totalPages,
  ]);

  const handleSelectCategory = useCallback(
    (categoryId) => {
      if (categoryId === selectedCategory) return;
      setIsLoading(true);
      setError(null);
      setSelectedCategory(categoryId);
    },
    [selectedCategory],
  );

  const handleApplyFilter = useCallback(
    ({ sortBy: nextSort, minRating: nextRating }) => {
      setFilterSheetVisible(false);
      if (nextSort === sortBy && nextRating === minRating) return;
      setIsLoading(true);
      setError(null);
      setSortBy(nextSort);
      setMinRating(nextRating);
    },
    [minRating, sortBy],
  );

  const handleResetFilters = useCallback(() => {
    setFilterSheetVisible(false);
    setIsLoading(true);
    setError(null);
    setQuery('');
    setSelectedCategory('all');
    setSortBy('popularity');
    setMinRating(0);
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  const handlePickRecentSearch = useCallback((term) => {
    setIsLoading(true);
    setQuery(term);
    setIsSearchFocused(false);
    Keyboard.dismiss();
  }, []);

  const handleClearRecentSearches = useCallback(async () => {
    await recentSearchesStorage.clearRecentSearches();
    setRecentSearches([]);
  }, []);

  const handleSubmitSearch = useCallback(async () => {
    const trimmed = query.trim();
    setIsSearchFocused(false);
    if (trimmed.length >= 2) {
      const updated = await recentSearchesStorage.addRecentSearch(trimmed);
      setRecentSearches(updated);
    }
  }, [query]);

  const handleOpenService = useCallback((service) => {
    router.push(`/service/${service.id}`);
  }, []);

  const renderServiceItem = useCallback(
    ({ item }) => <ServiceListItem service={item} onPress={handleOpenService} />,
    [handleOpenService],
  );

  const showRecentSearches =
    isSearchFocused && query.trim().length === 0 && recentSearches.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={TYPOGRAPHY.h2}>Explore Services</Text>
          {!isLoading && !error ? (
            <Text style={styles.countText}>
              {totalItems} {totalItems === 1 ? 'service' : 'services'}
            </Text>
          ) : null}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <SearchBar
              inputRef={inputRef}
              value={query}
              onChangeText={(text) => {
                setQuery(text);
              }}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onSubmitEditing={handleSubmitSearch}
              placeholder="Search AC repair, plumbing, cleaning..."
              accessibilityLabel="Search services"
            />
          </View>

          <Pressable
            onPress={() => setFilterSheetVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Sort and filter services"
            style={({ pressed }) => [
              styles.filterBtn,
              activeFilterCount > 0 && styles.filterBtnActive,
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFilterCount > 0 ? COLORS.white : COLORS.inkPrimary}
            />
            {activeFilterCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {showRecentSearches ? (
          <View style={styles.recentBox}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentTitle}>Recent searches</Text>
              <Pressable
                onPress={handleClearRecentSearches}
                accessibilityRole="button"
                accessibilityLabel="Clear recent searches"
                hitSlop={8}>
                <Text style={styles.clearRecent}>Clear</Text>
              </Pressable>
            </View>
            <View style={styles.recentChips}>
              {recentSearches.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => handlePickRecentSearch(term)}
                  accessibilityRole="button"
                  accessibilityLabel={`Search ${term}`}
                  style={({ pressed }) => [
                    styles.recentChip,
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons name="time-outline" size={14} color={COLORS.inkSecondary} />
                  <Text style={styles.recentChipText}>{term}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {categoryChips.map((cat) => (
            <FilterChip
              key={cat.id}
              label={cat.name}
              selected={selectedCategory === cat.id}
              onPress={() => handleSelectCategory(cat.id)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.statePad}>
          <ListSkeleton count={5} />
        </View>
      ) : error ? (
        <View style={styles.statePad}>
          <ErrorState message={error} onRetry={handleRetry} />
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item.id}
          renderItem={renderServiceItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
                <Loader size="small" />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No services found"
              subtitle="Try a different keyword, category, or rating filter."
              actionLabel="Clear Filters"
              onActionPress={handleResetFilters}
            />
          }
        />
      )}

      <FilterSheet
        visible={filterSheetVisible}
        sortBy={sortBy}
        minRating={minRating}
        onApply={handleApplyFilter}
        onReset={handleResetFilters}
        onClose={() => setFilterSheetVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  searchWrap: {
    flex: 1,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },
  recentBox: {
    marginHorizontal: SPACING.lg,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentTitle: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  clearRecent: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    minHeight: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkPrimary,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  statePad: {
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
  footerLoader: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
