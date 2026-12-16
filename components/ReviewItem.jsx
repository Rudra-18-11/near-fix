import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { RatingStars } from './RatingStars';

function ReviewItemBase({ review }) {
  const initials = String(review.userName || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.authorRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.authorMeta}>
            <Text style={TYPOGRAPHY.bodySemi} numberOfLines={1}>
              {review.userName}
            </Text>
            <Text style={styles.date}>{review.createdAt}</Text>
          </View>
        </View>
        <RatingStars rating={review.rating} size={13} />
      </View>
      <Text style={styles.comment}>{review.comment}</Text>
    </View>
  );
}

export const ReviewItem = React.memo(ReviewItemBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
  },
  authorMeta: {
    flex: 1,
  },
  date: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
  comment: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
});
