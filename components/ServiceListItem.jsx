import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';
import { RatingStars } from './RatingStars';

function ServiceListItemBase({ service, onPress }) {
  const title = service.name || service.title;
  const price = service.startingPrice ?? service.price;
  const desc = service.shortDescription || service.description;
  const durationLabel = service.duration || `${service.durationMinutes || 45} mins`;
  const iconColor = COLORS[service.tintKey] || COLORS.primary;
  const bgColor = COLORS[service.bgKey] || COLORS.primaryLight;

  return (
    <Pressable
      onPress={() => onPress?.(service)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, starting at ${formatCurrency(price)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.thumb, { backgroundColor: bgColor }]}>
        <Ionicons
          name={service.iconName || 'construct-outline'}
          size={26}
          color={iconColor}
        />
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {service.isPopular ? (
            <View style={styles.popPill}>
              <Text style={styles.popText}>Popular</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <RatingStars rating={service.rating} count={service.reviewCount} size={13} />
          <Text style={styles.dot}>•</Text>
          <Ionicons name="time-outline" size={13} color={COLORS.inkSecondary} />
          <Text style={styles.duration}>{durationLabel}</Text>
        </View>

        <Text style={styles.desc} numberOfLines={2}>
          {desc}
        </Text>

        <View style={styles.footer}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatCurrency(price)}</Text>
            {service.originalPrice ? (
              <Text style={styles.originalPrice}>
                {formatCurrency(service.originalPrice)}
              </Text>
            ) : null}
          </View>
          <View style={styles.ctaRow}>
            <Text style={styles.ctaText}>Details</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export const ServiceListItem = React.memo(ServiceListItemBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  pressed: {
    opacity: 0.92,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.h3,
    flex: 1,
  },
  popPill: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  popText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.warning,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    color: COLORS.inkMuted,
  },
  duration: {
    ...TYPOGRAPHY.caption,
  },
  desc: {
    ...TYPOGRAPHY.caption,
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.xs,
  },
  price: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  originalPrice: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkMuted,
    textDecorationLine: 'line-through',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
});
