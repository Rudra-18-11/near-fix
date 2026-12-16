import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';

function PricingOptionBase({ option, selected = false, onSelect }) {
  return (
    <Pressable
      onPress={() => onSelect?.(option)}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${option.label}, ${formatCurrency(option.price)}`}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={styles.left}>
        <Ionicons
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={20}
          color={selected ? COLORS.primary : COLORS.inkMuted}
        />
        <View style={styles.textCol}>
          <Text style={styles.label} numberOfLines={2}>
            {option.label}
          </Text>
          <Text style={styles.duration}>{option.duration}</Text>
        </View>
      </View>
      <Text style={[styles.price, selected && styles.priceSelected]}>
        {formatCurrency(option.price)}
      </Text>
    </Pressable>
  );
}

export const PricingOption = React.memo(PricingOptionBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 58,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: SPACING.md,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  pressed: {
    opacity: 0.9,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  label: {
    ...TYPOGRAPHY.bodySemi,
  },
  duration: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  price: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  priceSelected: {
    color: COLORS.primary,
  },
});
