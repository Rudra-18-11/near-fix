import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CartFloatingBar } from '../../components/CartFloatingBar';
import { CategoryItem } from '../../components/CategoryItem';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LocationSheet } from '../../components/LocationSheet';
import { OfferBanner } from '../../components/OfferBanner';
import { PaginationDots } from '../../components/PaginationDots';
import { SearchBar } from '../../components/SearchBar';
import { SectionHeader } from '../../components/SectionHeader';
import { ServiceCard } from '../../components/ServiceCard';
import { HomeSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useBooking } from '../../hooks/useBooking';
import { useLocation } from '../../hooks/useLocation';
import {
  getCategories,
  getOffers,
  getPopularServices,
  getRecommendedServices,
} from '../../services/serviceCatalog';

const OFFER_AUTO_SCROLL_MS = 4000;
const TOP_EDGES = ['top'];

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { location, isLocating, refreshLocation, selectLocation } = useLocation();
  const { cart, cartCount, addToCart, decrementCartItem } = useBooking();

  const [categories, setCategories] = useState([]);
  const [offers, setOffers] = useState([]);
  const [popularServices, setPopularServices] = useState([]);
  const [recommendedServices, setRecommendedServices] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showLocationSheet, setShowLocationSheet] = useState(false);

  const offerListRef = useRef(null);
  const [offerScrollX] = useState(() => new Animated.Value(0));
  const offerIndexRef = useRef(0);
  const [isOfferPaused, setIsOfferPaused] = useState(false);

  const offerCardWidth = Math.max(width - SPACING.lg * 2, 260);
  const offerSnapInterval = offerCardWidth + SPACING.md;

  const firstName = useMemo(() => {
    const raw = String(user?.name || '').trim();
    if (!raw) return 'there';
    return raw.split(/\s+/)[0] || 'there';
  }, [user?.name]);

  const fetchHomeData = useCallback(async ({ signal } = {}) => {
    const [cats, offerList, popular, recommended] = await Promise.all([
      getCategories({ signal }),
      getOffers({ signal }),
      getPopularServices({ signal }),
      getRecommendedServices({ signal }),
    ]);
    return { cats, offerList, popular, recommended };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    (async () => {
      try {
        const data = await fetchHomeData({ signal: controller.signal });
        if (!active) return;
        setCategories(data.cats);
        setOffers(data.offerList);
        setPopularServices(data.popular);
        setRecommendedServices(data.recommended);
      } catch (err) {
        if (active && !err?.isCanceled) {
          setError(err?.message || 'Unable to load home services.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchHomeData]);

  // Auto-scroll offers carousel; pause while user touches/drags
  useEffect(() => {
    if (isOfferPaused || offers.length <= 1 || isLoading) return undefined;
    const timer = setInterval(() => {
      const nextIdx = (offerIndexRef.current + 1) % offers.length;
      offerIndexRef.current = nextIdx;
      offerListRef.current?.scrollToOffset({
        offset: nextIdx * offerSnapInterval,
        animated: true,
      });
    }, OFFER_AUTO_SCROLL_MS);

    return () => clearInterval(timer);
  }, [isLoading, isOfferPaused, offerSnapInterval, offers.length]);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchHomeData();
      setCategories(data.cats);
      setOffers(data.offerList);
      setPopularServices(data.popular);
      setRecommendedServices(data.recommended);
    } catch (err) {
      setError(err?.message || 'Unable to load home services.');
    } finally {
      setIsLoading(false);
    }
  }, [fetchHomeData]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const [data] = await Promise.all([fetchHomeData(), refreshLocation()]);
      setCategories(data.cats);
      setOffers(data.offerList);
      setPopularServices(data.popular);
      setRecommendedServices(data.recommended);
    } catch (err) {
      setError(err?.message || 'Unable to refresh home services.');
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchHomeData, refreshLocation]);

  const visibleCategories = useMemo(
    () => (showAllCategories ? categories : categories.slice(0, 8)),
    [categories, showAllCategories]
  );

  const getQty = useCallback(
    (serviceId) => cart.find((c) => c.service.id === serviceId)?.quantity ?? 0,
    [cart]
  );

  const renderPopularItem = useCallback(
    ({ item }) => (
      <ServiceCard
        service={item}
        horizontal
        onPress={() => router.push(`/service/${item.id}`)}
      />
    ),
    []
  );

  const renderRecommendedItem = useCallback(
    ({ item }) => (
      <View style={styles.verticalCardWrap}>
        <ServiceCard
          service={item}
          quantity={getQty(item.id)}
          onPress={() => router.push(`/service/${item.id}`)}
          onAdd={() => addToCart(item)}
          onDecrement={() => decrementCartItem(item.id)}
        />
      </View>
    ),
    [addToCart, decrementCartItem, getQty]
  );

  const renderOfferItem = useCallback(
    ({ item }) => (
      <OfferBanner
        offer={item}
        width={offerCardWidth}
        onPress={(selected) =>
          Alert.alert(
            selected.title,
            `Use promo code ${selected.code} at booking checkout.`
          )
        }
      />
    ),
    [offerCardWidth]
  );

  const headerSectionElement = useMemo(
    () => (
      <View style={styles.headerSections}>
        {/* Offers Carousel */}
        {offers.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Animated.FlatList
              ref={offerListRef}
              data={offers}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={offerSnapInterval}
              decelerationRate="fast"
              contentContainerStyle={styles.offerList}
              scrollEventThrottle={16}
              onTouchStart={() => setIsOfferPaused(true)}
              onScrollBeginDrag={() => setIsOfferPaused(true)}
              onTouchEnd={() => setIsOfferPaused(false)}
              onScrollEndDrag={() => setIsOfferPaused(false)}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(
                  e.nativeEvent.contentOffset.x / Math.max(offerSnapInterval, 1)
                );
                offerIndexRef.current = Math.min(Math.max(idx, 0), offers.length - 1);
                setIsOfferPaused(false);
              }}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { x: offerScrollX } } }],
                { useNativeDriver: false }
              )}
              renderItem={renderOfferItem}
            />
            <PaginationDots
              count={offers.length}
              scrollX={offerScrollX}
              pageWidth={offerSnapInterval}
              onSelectIndex={(idx) => {
                offerIndexRef.current = idx;
                offerListRef.current?.scrollToOffset({
                  offset: idx * offerSnapInterval,
                  animated: true,
                });
              }}
            />
          </View>
        ) : null}

        {/* Categories 4-column Grid */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Categories"
            actionLabel={
              categories.length > 8
                ? showAllCategories
                  ? 'Show less'
                  : 'See all'
                : undefined
            }
            onActionPress={() => setShowAllCategories((prev) => !prev)}
          />
          <View style={styles.catGrid}>
            {visibleCategories.map((cat) => (
              <View key={cat.id} style={styles.catCell}>
                <CategoryItem
                  category={cat}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/explore',
                      params: { categoryId: cat.id },
                    })
                  }
                />
              </View>
            ))}
          </View>
        </View>

        {/* Popular Services Horizontal FlatList */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Popular Services"
            actionLabel="Explore"
            onActionPress={() => router.push('/(tabs)/explore')}
          />
          <FlatList
            data={popularServices}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.popularList}
            renderItem={renderPopularItem}
          />
        </View>

        {/* Recommended Near You Header */}
        <SectionHeader
          title="Recommended Near You"
          subtitle={`Available around ${location.area}`}
        />
      </View>
    ),
    [
      categories.length,
      location.area,
      offerScrollX,
      offerSnapInterval,
      offers,
      popularServices,
      renderOfferItem,
      renderPopularItem,
      showAllCategories,
      visibleCategories,
    ]
  );

  return (
    <SafeAreaView style={styles.safe} edges={TOP_EDGES}>
      {/* Sticky Top Header + Search Bar */}
      <View style={styles.topBar}>
        <View style={styles.headerRow}>
          <View style={styles.greetingCol}>
            <Text style={styles.greeting} numberOfLines={1}>
              Hi, {firstName}
            </Text>
            <Pressable
              onPress={() => setShowLocationSheet(true)}
              accessibilityRole="button"
              accessibilityLabel={`Service location ${location.area}, ${location.city}. Tap to change.`}
              style={styles.locationBtn}>
              <Ionicons name="location" size={16} color={COLORS.primary} />
              <Text
                style={[
                  styles.locationText,
                  location.needsSelection && styles.locationPrompt,
                ]}
                numberOfLines={1}
                ellipsizeMode="tail">
                {location.area}, {location.city}
              </Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.inkSecondary} />
            </Pressable>
          </View>

          <Pressable
            onPress={() =>
              Alert.alert(
                'Notifications',
                'Booking confirmations, technician ETAs, and offer alerts appear here.'
              )
            }
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={22} color={COLORS.ink} />
          </Pressable>
        </View>

        <SearchBar
          onPress={() =>
            router.push({
              pathname: '/(tabs)/explore',
              params: { focusSearch: 'true' },
            })
          }
          placeholder="Search plumbing, AC service, cleaning..."
          accessibilityLabel="Search services on Explore tab"
        />
      </View>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <HomeSkeleton />
        </View>
      ) : error ? (
        <ErrorState
          title="Could not load services"
          message={error}
          onRetry={handleRetry}
        />
      ) : (
        <FlatList
          data={recommendedServices}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={headerSectionElement}
          ListEmptyComponent={
            <EmptyState
              icon="construct-outline"
              title="No services available nearby"
              subtitle="Try selecting another service city or pull to refresh."
              actionLabel="Change Location"
              onActionPress={() => setShowLocationSheet(true)}
            />
          }
          renderItem={renderRecommendedItem}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            cartCount > 0 && { paddingBottom: 100 },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <CartFloatingBar bottomOffset={14} />

      <LocationSheet
        visible={showLocationSheet}
        currentLocation={location}
        isLocating={isLocating}
        onUseCurrentLocation={refreshLocation}
        onConfirmLocation={selectLocation}
        onClose={() => setShowLocationSheet(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
    backgroundColor: COLORS.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  greetingCol: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    minHeight: 44,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  locationText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    flexShrink: 1,
  },
  locationPrompt: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  skeletonWrap: {
    paddingHorizontal: SPACING.lg,
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  headerSections: {
    gap: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  sectionBlock: {
    gap: SPACING.sm,
  },
  offerList: {
    gap: SPACING.md,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SPACING.xs,
  },
  catCell: {
    width: '25%',
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  popularList: {
    gap: SPACING.md,
    paddingRight: SPACING.md,
  },
  verticalCardWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
});
