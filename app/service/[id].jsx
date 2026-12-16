import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Accordion } from '../../components/Accordion';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { PricingOption } from '../../components/PricingOption';
import { ProfessionalCard } from '../../components/ProfessionalCard';
import { RatingBreakdown } from '../../components/RatingBreakdown';
import { RatingStars } from '../../components/RatingStars';
import { ReviewItem } from '../../components/ReviewItem';
import { SectionHeader } from '../../components/SectionHeader';
import { DetailSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useLocation } from '../../hooks/useLocation';
import {
  getProfessionalsForService,
  getReviews,
  getServiceById,
} from '../../services/serviceCatalog';
import { formatCurrency } from '../../utils/formatters';

export default function ServiceDetailScreen() {
  const params = useLocalSearchParams();
  const serviceId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { location } = useLocation();
  const lat = location?.coordinates?.latitude;
  const lng = location?.coordinates?.longitude;

  const isBookingNavPendingRef = useRef(false);

  const [service, setService] = useState(null);
  const [professionals, setProfessionals] = useState([]);
  const [reviewsData, setReviewsData] = useState({
    items: [],
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [selectedPricingId, setSelectedPricingId] = useState(null);
  const [selectedProId, setSelectedProId] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      isBookingNavPendingRef.current = false;
    }, []),
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    (async () => {
      if (!serviceId) {
        if (active) {
          setNotFound(true);
          setIsLoading(false);
        }
        return;
      }

      try {
        const fetchedService = await getServiceById(serviceId, {
          signal: controller.signal,
        });
        if (!active) return;

        if (!fetchedService) {
          setNotFound(true);
          setService(null);
          setIsLoading(false);
          return;
        }

        const [pros, reviews] = await Promise.all([
          getProfessionalsForService(serviceId, {
            lat,
            lng,
            sortBy: 'rating',
            signal: controller.signal,
          }),
          getReviews(serviceId, {
            page: 1,
            pageSize: 3,
            signal: controller.signal,
          }),
        ]);

        if (!active) return;

        setService(fetchedService);
        setProfessionals(pros);
        setReviewsData(reviews);
        setSelectedPricingId(fetchedService.pricingOptions?.[0]?.id || null);
        setNotFound(false);
        setError(null);
      } catch (err) {
        if (!active || err?.isCanceled) return;
        setError(err?.message || 'Unable to load service details.');
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [lat, lng, retryCount, serviceId]);

  const selectedPricing = useMemo(() => {
    if (!service?.pricingOptions?.length) return null;
    return (
      service.pricingOptions.find((opt) => opt.id === selectedPricingId) ||
      service.pricingOptions[0]
    );
  }, [selectedPricingId, service]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore');
    }
  }, []);

  const handleShare = useCallback(async () => {
    if (!service) return;
    try {
      await Share.share({
        message: `Check out ${service.name} on NearFix starting at ${formatCurrency(
          selectedPricing?.price ?? service.startingPrice,
        )}`,
      });
    } catch {
      // User dismissed share sheet
    }
  }, [selectedPricing, service]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setNotFound(false);
    setRetryCount((c) => c + 1);
  }, []);

  const handleBookNow = useCallback(() => {
    if (!service || isBookingNavPendingRef.current) return;
    isBookingNavPendingRef.current = true;
    router.push({
      pathname: '/booking',
      params: {
        serviceId: service.id,
        pricingOptionId: selectedPricing?.id || '',
        professionalId: selectedProId || '',
      },
    });
  }, [selectedPricing, selectedProId, service]);

  const renderProCard = useCallback(
    ({ item }) => (
      <ProfessionalCard
        pro={item}
        horizontal
        selected={selectedProId === item.id}
        onPress={() =>
          setSelectedProId((prev) => (prev === item.id ? null : item.id))
        }
      />
    ),
    [selectedProId],
  );

  const iconColor = COLORS[service?.tintKey] || COLORS.primary;
  const heroBg = COLORS[service?.bgKey] || COLORS.primaryLight;
  const displayPrice = selectedPricing?.price ?? service?.startingPrice ?? 0;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.stickyHeader} edges={['top']}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={22} color={COLORS.inkPrimary} />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {service?.name || 'Service Details'}
        </Text>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setIsFavorite((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite ? 'Remove from favorites' : 'Save to favorites'
            }
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={22}
              color={isFavorite ? COLORS.danger : COLORS.inkPrimary}
            />
          </Pressable>

          <Pressable
            onPress={handleShare}
            disabled={!service}
            accessibilityRole="button"
            accessibilityLabel="Share service"
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
            <Ionicons name="share-social-outline" size={21} color={COLORS.inkPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>

      {isLoading ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <DetailSkeleton />
        </ScrollView>
      ) : error ? (
        <View style={styles.centerWrap}>
          <ErrorState message={error} onRetry={handleRetry} />
        </View>
      ) : notFound || !service ? (
        <View style={styles.centerWrap}>
          <EmptyState
            icon="alert-circle-outline"
            title="Service not found"
            subtitle="This service may have been moved or is unavailable in your area."
            actionLabel="Browse Services"
            onActionPress={() => router.replace('/(tabs)/explore')}
          />
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            <View style={[styles.heroCard, { backgroundColor: heroBg }]}>
              <View style={styles.heroIconWrap}>
                <Ionicons
                  name={service.iconName || 'construct-outline'}
                  size={34}
                  color={iconColor}
                />
              </View>
              <Text style={styles.heroTitle}>{service.name}</Text>
              <View style={styles.heroMetaRow}>
                <RatingStars rating={service.rating} size={15} showValue />
                <Text style={styles.metaText}>
                  ({service.reviewCount} reviews)
                </Text>
                <Text style={styles.metaDot}>•</Text>
                <Ionicons name="time-outline" size={14} color={COLORS.inkSecondary} />
                <Text style={styles.metaText}>{service.duration}</Text>
              </View>
              <View style={styles.priceBadge}>
                <Text style={styles.priceBadgeText}>
                  Starts at {formatCurrency(service.startingPrice)}
                </Text>
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeader title="About this service" />
              <Text style={styles.description}>{service.fullDescription}</Text>
            </View>

            <View style={styles.section}>
              <SectionHeader title="What is included" />
              <View style={styles.checkCard}>
                {(service.whatsIncluded || []).map((item) => (
                  <View key={item} style={styles.checkRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.success}
                    />
                    <Text style={styles.checkText}>{item}</Text>
                  </View>
                ))}
              </View>

              {(service.whatsNotIncluded || []).length > 0 ? (
                <View style={[styles.checkCard, styles.excludedCard]}>
                  <Text style={styles.excludedHeading}>Not included</Text>
                  {service.whatsNotIncluded.map((item) => (
                    <View key={item} style={styles.checkRow}>
                      <Ionicons
                        name="close-circle-outline"
                        size={18}
                        color={COLORS.danger}
                      />
                      <Text style={styles.checkText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {(service.pricingOptions || []).length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Select Package"
                  subtitle="Transparent upfront pricing"
                />
                <View style={styles.stackGap}>
                  {service.pricingOptions.map((option) => (
                    <PricingOption
                      key={option.id}
                      option={option}
                      selected={selectedPricing?.id === option.id}
                      onSelect={(opt) => setSelectedPricingId(opt.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.section}>
              <SectionHeader
                title="Nearby Professionals"
                subtitle={
                  selectedProId
                    ? 'Tap again to clear selection'
                    : 'Optional: pick a preferred expert'
                }
              />
              {professionals.length === 0 ? (
                <View style={styles.inlineEmptyCard}>
                  <EmptyState
                    icon="people-outline"
                    title="No professionals nearby right now"
                    subtitle="You can still book and we will assign the next available verified partner."
                  />
                </View>
              ) : (
                <FlatList
                  data={professionals}
                  horizontal
                  keyExtractor={(item) => item.id}
                  renderItem={renderProCard}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.proList}
                  ItemSeparatorComponent={() => <View style={styles.proSep} />}
                />
              )}
            </View>

            <View style={styles.section}>
              <SectionHeader
                title="Ratings & Reviews"
                actionLabel={reviewsData.totalReviews > 0 ? 'See all' : undefined}
                onActionPress={
                  reviewsData.totalReviews > 0
                    ? () => router.push(`/service/reviews/${service.id}`)
                    : undefined
                }
              />

              {reviewsData.totalReviews === 0 ? (
                <View style={styles.inlineEmptyCard}>
                  <EmptyState
                    icon="chatbubble-ellipses-outline"
                    title="No reviews yet"
                    subtitle="Customer reviews for this service will appear here soon."
                  />
                </View>
              ) : (
                <View style={styles.stackGap}>
                  <RatingBreakdown
                    averageRating={reviewsData.averageRating}
                    totalReviews={reviewsData.totalReviews}
                    breakdown={reviewsData.ratingBreakdown}
                  />
                  {reviewsData.items.map((review) => (
                    <ReviewItem key={review.id} review={review} />
                  ))}
                  {reviewsData.totalReviews > 3 ? (
                    <Button
                      title={`See all ${reviewsData.totalReviews} reviews`}
                      variant="outline"
                      onPress={() => router.push(`/service/reviews/${service.id}`)}
                    />
                  ) : null}
                </View>
              )}
            </View>

            {(service.faqs || []).length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title="Frequently Asked Questions" />
                <View style={styles.stackGap}>
                  {service.faqs.map((faq) => (
                    <Accordion
                      key={faq.question}
                      title={faq.question}
                      content={faq.answer}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>

          <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
            <View style={styles.bottomPriceCol}>
              <Text style={styles.bottomLabel} numberOfLines={1}>
                {selectedPricing?.label || service.name}
              </Text>
              <Text style={styles.bottomPrice}>{formatCurrency(displayPrice)}</Text>
            </View>
            <Button
              title="Book Now"
              onPress={handleBookNow}
              style={styles.bookBtn}
            />
          </SafeAreaView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  stickyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...TYPOGRAPHY.h3,
    flex: 1,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  heroIconWrap: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  heroTitle: {
    ...TYPOGRAPHY.h2,
    marginTop: SPACING.xs,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  metaDot: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkMuted,
  },
  priceBadge: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  priceBadgeText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  section: {
    gap: SPACING.md,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
    lineHeight: 22,
  },
  checkCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  excludedCard: {
    backgroundColor: COLORS.dangerLight,
    borderColor: COLORS.borderLight,
  },
  excludedHeading: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  checkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkPrimary,
    flex: 1,
    lineHeight: 20,
  },
  stackGap: {
    gap: SPACING.md,
  },
  proList: {
    paddingVertical: SPACING.xs,
  },
  proSep: {
    width: SPACING.md,
  },
  inlineEmptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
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
    ...SHADOWS.lg,
  },
  bottomPriceCol: {
    flex: 1,
    gap: 2,
  },
  bottomLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  bottomPrice: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  bookBtn: {
    minWidth: 148,
  },
  pressed: {
    opacity: 0.72,
  },
});
