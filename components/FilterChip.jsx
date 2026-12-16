import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function FilterChipBase({ label, selected = false, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Filter ${label}`}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export const FilterChip = React.memo(FilterChipBase);

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pressed: {
    opacity: 0.88,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  labelSelected: {
    color: COLORS.white,
  },
});
