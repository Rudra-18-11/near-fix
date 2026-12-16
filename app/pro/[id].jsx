import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { CartFloatingBar } from '../../components/CartFloatingBar';
import { RatingStars } from '../../components/RatingStars';
import { SectionHeader } from '../../components/SectionHeader';
import { ServiceCard } from '../../components/ServiceCard';
import { COLORS } from '../../constants/colors';
import { RADIUS, SPACING } from '../../constants/spacing';
import { TYPOGRAPHY } from '../../constants/typography';
import { SERVICE_ITEMS } from '../../data/mockData';
import { useBooking } from '../../hooks/useBooking';

export default function ProDetailScreen() {
  const { id } = useLocalSearchParams();
  const { nearbyPros, cart, cartCount, addToCart, decrementCartItem } = useBooking();

  const pro = useMemo(
    () => nearbyPros.find((p) => p.id === id) || nearbyPros[0],
    [id, nearbyPros]
  );

  const proServices = useMemo(() => {
    if (!pro) return [];
    return SERVICE_ITEMS.filter((s) => pro.categoryIds.includes(s.categoryId));
  }, [pro]);

  const proName = pro?.name || 'Professional';
  const screenOptions = useMemo(() => ({ title: proName }), [proName]);

  if (!pro) {
    return (
      <View style={styles.empty}>
        <Text style={TYPOGRAPHY.body}>Professional not found.</Text>
      </View>
    );
  }

  const getQty = (serviceId) =>
    cart.find((c) => c.service.id === serviceId)?.quantity ?? 0;

  return (
    <View style={styles.container}>
      <Stack.Screen options={screenOptions} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          cartCount > 0 && { paddingBottom: 100 },
        ]}
        showsVerticalScrollIndicator={false}>
        <Card style={styles.profileCard}>
          <View style={styles.headerRow}>
            <View style={[styles.avatar, { backgroundColor: pro.avatarColor }]}>
              <Text style={styles.avatarText}>{pro.avatarInitials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={TYPOGRAPHY.h2}>{pro.name}</Text>
                {pro.verified && (
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                )}
              </View>
              <Text style={styles.skill}>{pro.primarySkill}</Text>
              <Text style={styles.area}>
                {pro.distanceKm} km away • {pro.areaName} • ETA {pro.etaMinutes} mins
              </Text>
            </View>
          </View>

          <View style={styles.metrics}>
            <View style={styles.metricBox}>
              <Text style={TYPOGRAPHY.h3}>★ {pro.rating.toFixed(2)}</Text>
              <Text style={styles.metricLabel}>{pro.reviewCount} reviews</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricBox}>
              <Text style={TYPOGRAPHY.h3}>{pro.completedJobs.toLocaleString()}</Text>
              <Text style={styles.metricLabel}>Jobs done</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricBox}>
              <Text style={TYPOGRAPHY.h3}>{pro.experienceYears} yrs</Text>
              <Text style={styles.metricLabel}>Experience</Text>
            </View>
          </View>

          <View style={styles.badgeStrip}>
            {pro.backgroundChecked && (
              <View style={styles.trustChip}>
                <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
                <Text style={styles.trustText}>Police & ID Verified</Text>
              </View>
            )}
            <View style={styles.trustChip}>
              <Ionicons name="chatbubbles-outline" size={14} color={COLORS.primary} />
              <Text style={styles.trustText}>{pro.languages.join(', ')}</Text>
            </View>
          </View>

          <Text style={styles.bio}>{pro.bio}</Text>
        </Card>

        <SectionHeader title={`Book with ${pro.name.split(' ')[0]}`} />
        <View style={styles.list}>
          {proServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              quantity={getQty(service.id)}
              onPress={() => router.push(`/service/${service.id}`)}
              onAdd={() => addToCart(service, pro.id)}
              onDecrement={() => decrementCartItem(service.id)}
            />
          ))}
        </View>

        <SectionHeader title="Customer Reviews" />
        <View style={styles.list}>
          {pro.recentReviews.map((rev) => (
            <Card key={rev.id} style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <Text style={TYPOGRAPHY.bodySemi}>{rev.customerName}</Text>
                <RatingStars rating={rev.rating} size={13} />
              </View>
              <Text style={styles.reviewService}>
                {rev.serviceTitle} • {rev.createdAt}
              </Text>
              <Text style={styles.reviewComment}>&ldquo;{rev.comment}&rdquo;</Text>
            </Card>
          ))}
        </View>
      </ScrollView>

      <CartFloatingBar bottomOffset={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  profileCard: {
    gap: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skill: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.inkSecondary,
  },
  area: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    marginTop: 2,
  },
  metrics: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  metricLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  badgeStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  trustText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
  bio: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  list: {
    gap: SPACING.md,
  },
  reviewCard: {
    gap: 4,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewService: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
  reviewComment: {
    ...TYPOGRAPHY.body,
    marginTop: 4,
  },
});
