import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function PaymentMethodItemBase({ method, selected = false, onSelect }) {
  return (
    <Pressable
      onPress={() => onSelect?.(method)}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${method.label}, ${method.subtitle}`}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.iconBox, selected && styles.iconBoxSelected]}>
        <Ionicons
          name={method.icon || 'card-outline'}
          size={22}
          color={selected ? COLORS.primary : COLORS.inkSecondary}
        />
      </View>

      <View style={styles.textCol}>
        <Text style={styles.title}>{method.label}</Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {method.subtitle}
        </Text>
      </View>

      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? COLORS.primary : COLORS.inkMuted}
      />
    </Pressable>
  );
}

export const PaymentMethodItem = React.memo(PaymentMethodItemBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 68,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    backgroundColor: COLORS.surface,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
