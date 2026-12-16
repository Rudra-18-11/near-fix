import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { RADIUS, SPACING } from '../constants/spacing';
import { SHADOWS } from '../constants/theme';
import { TYPOGRAPHY } from '../constants/typography';

export function CategoryCard({ category, onPress, compact = false }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact && styles.cardCompact,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.iconWrap, { backgroundColor: category.bgColor }]}>
        <Ionicons name={category.iconName} size={24} color={category.accentColor} />
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {category.name}
      </Text>
      {!compact && <Text style={styles.price}>From ₹{category.startingPrice}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  cardCompact: {
    paddingVertical: SPACING.sm,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.bodySemi,
    fontSize: 13,
    textAlign: 'center',
  },
  price: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
});
