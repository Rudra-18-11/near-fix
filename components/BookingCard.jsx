import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

const CANCELLABLE_STATUSES = new Set([
  'PENDING',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'PROFESSIONAL_ON_THE_WAY',
  'confirmed',
  'pro_assigned',
  'on_the_way',
  'arrived',
]);

function BookingCardBase({
  booking,
  onPress,
  onRebook,
  onRate,
  onCancel,
}) {
  const pro = booking.professional || booking.pro;
  const avatarBg =
    COLORS[pro?.avatarColorKey] || pro?.avatarColor || COLORS.primary;
  const total = booking.pricing?.total ?? 0;

  const isCompleted =
    booking.status === 'COMPLETED' || booking.status === 'completed';
  const isCancelled =
    booking.status === 'CANCELLED' || booking.status === 'cancelled';
  const canRebook = (isCompleted || isCancelled) && Boolean(onRebook);
  const canRate = isCompleted && !booking.reviewSubmitted && Boolean(onRate);
  const canCancel = CANCELLABLE_STATUSES.has(booking.status) && Boolean(onCancel);
  const showActions = Boolean(onPress) || canRebook || canRate || canCancel;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onPress?.(booking)}
        accessibilityRole="button"
        accessibilityLabel={`Booking ${booking.id}, ${booking.serviceName}`}
        style={({ pressed }) => [styles.mainArea, pressed && styles.pressed]}>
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
          <Text style={styles.metaText} numberOfLines={1}>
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

          <Text style={styles.price}>{formatCurrency(total)}</Text>
        </View>
      </Pressable>

      {showActions ? (
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onPress?.(booking)}
            accessibilityRole="button"
            accessibilityLabel={`View details for booking ${booking.id}`}
            style={({ pressed }) => [styles.actionBtn, styles.secondaryBtn, pressed && styles.pressed]}>
            <Text style={styles.secondaryBtnText}>View details</Text>
          </Pressable>

          {canCancel ? (
            <Pressable
              onPress={() => onCancel(booking)}
              accessibilityRole="button"
              accessibilityLabel={`Cancel booking ${booking.id}`}
              style={({ pressed }) => [styles.actionBtn, styles.dangerBtn, pressed && styles.pressed]}>
              <Text style={styles.dangerBtnText}>Cancel</Text>
            </Pressable>
          ) : null}

          {canRate ? (
            <Pressable
              onPress={() => onRate(booking)}
              accessibilityRole="button"
              accessibilityLabel={`Rate service for booking ${booking.id}`}
              style={({ pressed }) => [styles.actionBtn, styles.accentBtn, pressed && styles.pressed]}>
              <Ionicons name="star" size={14} color={COLORS.warning} />
              <Text style={styles.accentBtnText}>Rate</Text>
            </Pressable>
          ) : null}

          {canRebook ? (
            <Pressable
              onPress={() => onRebook(booking)}
              accessibilityRole="button"
              accessibilityLabel={`Rebook ${booking.serviceName}`}
              style={({ pressed }) => [styles.actionBtn, styles.primaryBtn, pressed && styles.pressed]}>
              <Ionicons name="refresh" size={14} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>Rebook</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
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
  mainArea: {
    gap: SPACING.sm,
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
    gap: SPACING.xs,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    flex: 1,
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
    width: SPACING.xxxl + SPACING.xs,
    height: SPACING.xxxl + SPACING.xs,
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
  price: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  actionBtn: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  secondaryBtn: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryBtnText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  dangerBtn: {
    backgroundColor: COLORS.dangerLight,
  },
  dangerBtnText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
  },
  accentBtn: {
    backgroundColor: COLORS.warningLight,
  },
  accentBtnText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
  },
  primaryBtnText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.white,
  },
  pressed: {
    opacity: 0.88,
  },
});
