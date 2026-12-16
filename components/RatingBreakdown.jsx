import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function RatingBreakdown({
  averageRating = 0,
  totalReviews = 0,
  breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
}) {
  const maxTotal = Math.max(totalReviews, 1);

  return (
    <View style={styles.container}>
      <View style={styles.summaryCol}>
        <Text style={styles.score}>{Number(averageRating).toFixed(1)}</Text>
        <View style={styles.stars}>
          <Ionicons name="star" size={16} color={COLORS.amber} />
          <Text style={styles.total}>{totalReviews} reviews</Text>
        </View>
      </View>

      <View style={styles.barsCol}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = breakdown?.[star] || 0;
          const pct = Math.round((count / maxTotal) * 100);
          return (
            <View key={star} style={styles.barRow}>
              <Text style={styles.starLabel}>{star}★</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%` }]} />
              </View>
              <Text style={styles.countLabel}>{count}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  summaryCol: {
    alignItems: 'center',
    minWidth: 76,
    gap: 2,
  },
  score: {
    ...TYPOGRAPHY.hero,
    color: COLORS.ink,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  total: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  barsCol: {
    flex: 1,
    gap: 5,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  starLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    width: 20,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.amber,
  },
  countLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
    width: 22,
    textAlign: 'right',
  },
});
