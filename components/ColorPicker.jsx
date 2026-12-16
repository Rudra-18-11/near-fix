import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const AVATAR_SWATCHES = [
  { key: 'primary', color: COLORS.primary, label: 'Indigo' },
  { key: 'teal', color: COLORS.teal, label: 'Teal' },
  { key: 'purple', color: COLORS.purple, label: 'Purple' },
  { key: 'orange', color: COLORS.orange, label: 'Orange' },
  { key: 'pink', color: COLORS.pink, label: 'Pink' },
  { key: 'success', color: COLORS.success, label: 'Emerald' },
  { key: 'darkCard', color: COLORS.darkCard, label: 'Slate' },
];

export function ColorPicker({ value, onChange, label = 'Avatar color' }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {AVATAR_SWATCHES.map((swatch) => {
          const selected = value === swatch.color;
          return (
            <Pressable
              key={swatch.key}
              onPress={() => onChange(swatch.color)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${swatch.label} avatar color`}
              accessibilityState={{ selected }}
              style={[
                styles.swatchOuter,
                selected && styles.swatchSelectedOuter,
              ]}>
              <View style={[styles.swatch, { backgroundColor: swatch.color }]}>
                {selected ? (
                  <Ionicons name="checkmark" size={16} color={COLORS.white} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  swatchOuter: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.transparent,
  },
  swatchSelectedOuter: {
    borderColor: COLORS.ink,
  },
  swatch: {
    width: SPACING.xxxl + SPACING.xs,
    height: SPACING.xxxl + SPACING.xs,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
