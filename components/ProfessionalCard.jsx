import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency, formatDistance } from '../utils/formatters';
import { RatingStars } from './RatingStars';
import { VerifiedBadge } from './VerifiedBadge';

function ProfessionalCardBase({
  pro,
  onPress,
  selected = false,
  horizontal = false,
}) {
  const avatarBg =
    COLORS[pro.avatarColorKey] || COLORS[pro.avatarColor] || COLORS.primary;
  const isVerified = Boolean(pro.isVerified ?? pro.verified);
  const isAvailable = Boolean(pro.isAvailableToday ?? pro.isAvailableNow);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Professional ${pro.name}, rating ${pro.rating}, ${formatDistance(pro.distanceKm)} away`}
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.cardHorizontal,
        selected && styles.selectedCard,
        pressed && styles.pressed,
      ]}>
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
          <Text style={styles.avatarText}>{pro.avatarInitials}</Text>
          {isAvailable ? <View style={styles.onlineDot} /> : null}
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {pro.name}
            </Text>
            {isVerified ? <VerifiedBadge compact /> : null}
          </View>
          <Text style={styles.skill} numberOfLines={1}>
            {pro.primarySkill}
          </Text>
          <View style={styles.statsRow}>
            <RatingStars rating={pro.rating} count={pro.reviewCount} size={12} />
            <Text style={styles.statMuted}>• {pro.experienceYears}y exp</Text>
          </View>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.locChip}>
          <Ionicons name="location-outline" size={13} color={COLORS.primary} />
          <Text style={styles.locText} numberOfLines={1}>
            {formatDistance(pro.distanceKm)} • {pro.areaName}
          </Text>
        </View>

        <View
          style={[
            styles.availPill,
            !isAvailable && { backgroundColor: COLORS.borderLight },
          ]}>
          <Text
            style={[
              styles.availText,
              !isAvailable && { color: COLORS.inkSecondary },
            ]}>
            {isAvailable
              ? pro.visitCharge > 0
                ? `${formatCurrency(pro.visitCharge)} visit`
                : 'Available today'
              : 'Tomorrow'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export const ProfessionalCard = React.memo(ProfessionalCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  cardHorizontal: {
    width: 268,
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.primaryLight,
  },
  pressed: {
    opacity: 0.9,
  },
  topRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 16,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  name: {
    ...TYPOGRAPHY.h3,
    flexShrink: 1,
  },
  skill: {
    ...TYPOGRAPHY.caption,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: 2,
  },
  statMuted: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  locChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  locText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
    flex: 1,
  },
  availPill: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  availText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.success,
  },
});
