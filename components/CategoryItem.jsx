import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

function CategoryItemBase({ category, onPress }) {
  const iconColor = COLORS[category.tintKey] || COLORS.primary;
  const bgColor = COLORS[category.bgKey] || COLORS.primaryLight;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Browse ${category.name} services`}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      <View style={[styles.iconBox, { backgroundColor: bgColor }]}>
        <Ionicons name={category.iconName} size={22} color={iconColor} />
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {category.name}
      </Text>
    </Pressable>
  );
}

export const CategoryItem = React.memo(CategoryItemBase);

const styles = StyleSheet.create({
  item: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: SPACING.xs,
    minHeight: 84,
    gap: SPACING.xs,
  },
  pressed: {
    opacity: 0.85,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  label: {
    ...TYPOGRAPHY.micro,
    color: COLORS.ink,
    textAlign: 'center',
    lineHeight: 14,
  },
});
