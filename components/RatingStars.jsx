import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';

export function RatingStars({
  rating = 5,
  count,
  size = 14,
  interactive = false,
  onChange,
}) {
  if (interactive) {
    return (
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable key={star} onPress={() => onChange?.(star)}>
            <Ionicons
              name={star <= rating ? 'star' : 'star-outline'}
              size={size}
              color={COLORS.amber}
            />
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Ionicons name="star" size={size} color={COLORS.amber} />
      <Text style={styles.ratingText}>{Number(rating).toFixed(2)}</Text>
      {typeof count === 'number' && (
        <Text style={styles.countText}>({count.toLocaleString()})</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  countText: {
    fontSize: 12,
    color: COLORS.inkSecondary,
  },
});
