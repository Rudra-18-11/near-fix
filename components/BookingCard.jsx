import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

function BookingCardBase({ booking, onPress }) {
  const pro = booking.professional || booking.pro;
  const avatarBg =
    COLORS[pro?.avatarColorKey] || pro?.avatarColor || COLORS.primary;
  const total = booking.pricing?.total ?? 0;

  return (
    <Pressable
      onPress={() => onPress?.(booking)}
      accessibilityRole="button"
      accessibilityLabel={`Booking ${booking.id}, ${booking.serviceName}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <StatusBadge status={booking.status} />
        <Text style={styles.bookingId}>#{booking.id}</Text>
      </View>

      <Text style={styles.serviceName} numberOfLines={2}>
        {booking.serviceName}
      </Text>
      {booking.pricingOptionLabel ? (
        <Text style={styles.packageLabel} numberOfLines={1}>
          {booking.pricingOptionLabel}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={14} color={COLORS.inkSecondary} />
        <Text style={styles.metaText}>
          {booking.dateLabel || booking.date} • {booking.timeSlot}
        </Text>
      </View>

      <View style={styles.bottomRow}>
        {pro ? (
          <View style={styles.proRow}>
            <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
              <Text style={styles.avatarText}>{pro.avatarInitials || 'NF'}</Text>
            </View>
            <View style={styles.proInfo}>
              <Text style={styles.proName} numberOfLines={1}>
                {pro.name}
              </Text>
              <Text style={styles.proSub} numberOfLines={1}>
                {pro.primarySkill || 'Verified Partner'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.proInfo}>
            <Text style={styles.proSub}>Assigning nearest partner</Text>
          </View>
        )}

        <View style={styles.priceCol}>
          <Text style={styles.price}>{formatCurrency(total)}</Text>
          <View style={styles.trackHint}>
            <Text style={styles.trackText}>View details</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export const BookingCard = React.memo(BookingCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  bookingId: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkMuted,
  },
  serviceName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  packageLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  proRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.white,
  },
  proInfo: {
    flex: 1,
  },
  proName: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  proSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  price: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  trackHint: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
  },
  pressed: {
    opacity: 0.9,
  },
});
