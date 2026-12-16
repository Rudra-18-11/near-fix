import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CartFloatingBar } from '../../components/CartFloatingBar';
import { ProfessionalCard } from '../../components/ProfessionalCard';
import { SectionHeader } from '../../components/SectionHeader';
import { ServiceCard } from '../../components/ServiceCard';
import { COLORS } from '../../constants/colors';
import { RADIUS, SPACING } from '../../constants/spacing';
import { TYPOGRAPHY } from '../../constants/typography';
import { SERVICE_CATEGORIES, SERVICE_ITEMS } from '../../data/mockData';
import { useBooking } from '../../hooks/useBooking';

export default function CategoryDetailScreen() {
  const { id } = useLocalSearchParams();
  const categoryId = id || 'plumber';

  const { cart, cartCount, addToCart, decrementCartItem, nearbyPros } = useBooking();

  const category = useMemo(
    () => SERVICE_CATEGORIES.find((c) => c.id === categoryId) || SERVICE_CATEGORIES[0],
    [categoryId]
  );

  const services = useMemo(
    () => SERVICE_ITEMS.filter((s) => s.categoryId === category.id),
    [category.id]
  );

  const matchingPros = useMemo(
    () => nearbyPros.filter((p) => p.categoryIds.includes(category.id)),
    [category.id, nearbyPros]
  );

  const getQty = (serviceId) =>
    cart.find((c) => c.service.id === serviceId)?.quantity ?? 0;

  const screenOptions = useMemo(() => ({ title: category.name }), [category.name]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={screenOptions} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          cartCount > 0 && { paddingBottom: 100 },
        ]}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.banner,
            { backgroundColor: COLORS[category.bgKey] || COLORS.primaryLight },
          ]}>
          <View style={styles.bannerTop}>
            <View style={[styles.iconBox, { backgroundColor: COLORS.surface }]}>
              <Ionicons
                name={category.iconName}
                size={28}
                color={COLORS[category.tintKey] || COLORS.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={TYPOGRAPHY.h1}>{category.name}</Text>
              <Text style={styles.bannerTag}>{category.tagline}</Text>
            </View>
          </View>

          <View style={styles.promiseRow}>
            <View style={styles.promiseChip}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
              <Text style={styles.promiseText}>{category.warrantyDays}-day warranty</Text>
            </View>
            <View style={styles.promiseChip}>
              <Ionicons name="time" size={14} color={COLORS.primary} />
              <Text style={styles.promiseText}>
                Avg arrival {category.avgEtaMinutes} mins
              </Text>
            </View>
            <View style={styles.promiseChip}>
              <Ionicons name="people" size={14} color={COLORS.ink} />
              <Text style={styles.promiseText}>{matchingPros.length} pros nearby</Text>
            </View>
          </View>
        </View>

        <SectionHeader title="Select Services" />
        <View style={styles.list}>
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              quantity={getQty(service.id)}
              onPress={() => router.push(`/service/${service.id}`)}
              onAdd={() => addToCart(service)}
              onDecrement={() => decrementCartItem(service.id)}
            />
          ))}
        </View>

        {matchingPros.length > 0 && (
          <>
            <SectionHeader title={`Available ${category.name} Pros`} />
            <View style={styles.list}>
              {matchingPros.map((pro) => (
                <ProfessionalCard
                  key={pro.id}
                  pro={pro}
                  onPress={() => router.push(`/pro/${pro.id}`)}
                />
              ))}
            </View>
          </>
        )}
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
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  banner: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTag: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  promiseRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  promiseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  promiseText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
  list: {
    gap: SPACING.md,
  },
});
