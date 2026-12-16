import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';
import { RatingStars } from './RatingStars';

function ServiceCardBase({
  service,
  quantity = 0,
  horizontal = false,
  onPress,
  onAdd,
  onDecrement,
}) {
  const title = service.name || service.title;
  const price = service.startingPrice ?? service.price;
  const description = service.shortDescription || service.description;
  const durationLabel = service.duration || `${service.durationMinutes || 45} mins`;
  const iconColor = COLORS[service.tintKey] || COLORS.primary;
  const bgColor = COLORS[service.bgKey] || COLORS.primaryLight;

  const handleAdd = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onAdd?.();
  };

  const handleDecrement = () => {
    Haptics.selectionAsync().catch(() => {});
    onDecrement?.();
  };

  if (horizontal) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title}, starting at ${formatCurrency(price)}`}
        style={({ pressed }) => [styles.hCard, pressed && styles.pressed]}>
        <View style={[styles.hIconBox, { backgroundColor: bgColor }]}>
          <Ionicons
            name={service.iconName || 'construct-outline'}
            size={24}
            color={iconColor}
          />
          <View style={styles.hRatingBadge}>
            <Ionicons name="star" size={11} color={COLORS.amber} />
            <Text style={styles.hRatingText}>{Number(service.rating).toFixed(1)}</Text>
          </View>
        </View>
        <Text style={styles.hTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.hMeta} numberOfLines={1}>
          {durationLabel} • {service.reviewCount.toLocaleString()} reviews
        </Text>
        <View style={styles.hBottom}>
          <Text style={styles.price}>{formatCurrency(price)}</Text>
          {service.originalPrice ? (
            <Text style={styles.originalPrice}>
              {formatCurrency(service.originalPrice)}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatCurrency(price)}`}
      style={({ pressed }) => [styles.vCard, pressed && onPress && styles.pressed]}>
      <View style={[styles.vThumb, { backgroundColor: bgColor }]}>
        <Ionicons
          name={service.iconName || 'construct-outline'}
          size={24}
          color={iconColor}
        />
      </View>

      <View style={styles.vBody}>
        <Text style={styles.vTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.vMetaRow}>
          <RatingStars rating={service.rating} count={service.reviewCount} size={12} />
          <Text style={styles.dot}>•</Text>
          <Text style={styles.durationText}>{durationLabel}</Text>
        </View>
        <Text style={styles.vDesc} numberOfLines={2}>
          {description}
        </Text>
        <View style={styles.vFooter}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatCurrency(price)}</Text>
            {service.originalPrice ? (
              <Text style={styles.originalPrice}>
                {formatCurrency(service.originalPrice)}
              </Text>
            ) : null}
          </View>

          {onAdd ? (
            quantity === 0 ? (
              <Pressable
                onPress={handleAdd}
                accessibilityRole="button"
                accessibilityLabel={`Add ${title}`}
                style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
                <Text style={styles.addBtnText}>Add</Text>
                <Ionicons name="add" size={16} color={COLORS.primary} />
              </Pressable>
            ) : (
              <View style={styles.stepper}>
                <Pressable
                  onPress={handleDecrement}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove one ${title}`}
                  style={styles.stepBtn}>
                  <Ionicons name="remove" size={16} color={COLORS.white} />
                </Pressable>
                <Text style={styles.stepCount}>{quantity}</Text>
                <Pressable
                  onPress={handleAdd}
                  accessibilityRole="button"
                  accessibilityLabel={`Add one more ${title}`}
                  style={styles.stepBtn}>
                  <Ionicons name="add" size={16} color={COLORS.white} />
                </Pressable>
              </View>
            )
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export const ServiceCard = React.memo(ServiceCardBase);

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.9,
  },
  hCard: {
    width: 210,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.xs,
    ...SHADOWS.sm,
  },
  hIconBox: {
    height: 74,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: SPACING.xs,
  },
  hRatingBadge: {
    position: 'absolute',
    bottom: SPACING.xs,
    right: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  hRatingText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.ink,
  },
  hTitle: {
    ...TYPOGRAPHY.bodySemi,
    minHeight: 38,
  },
  hMeta: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  hBottom: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  vCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  vThumb: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vBody: {
    flex: 1,
    gap: 4,
  },
  vTitle: {
    ...TYPOGRAPHY.h3,
  },
  vMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    color: COLORS.inkMuted,
  },
  durationText: {
    ...TYPOGRAPHY.caption,
  },
  vDesc: {
    ...TYPOGRAPHY.caption,
    lineHeight: 17,
  },
  vFooter: {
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  addBtnText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    minHeight: 44,
  },
  stepBtn: {
    minWidth: 36,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCount: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.white,
    minWidth: 18,
    textAlign: 'center',
  },
});
