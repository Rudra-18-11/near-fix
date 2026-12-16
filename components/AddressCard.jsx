import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

const LABEL_ICONS = {
  Home: 'home-outline',
  Work: 'briefcase-outline',
  Office: 'briefcase-outline',
  Other: 'location-outline',
};

function AddressCardBase({
  address,
  selected = false,
  onSelect,
  onEdit,
  onDelete,
}) {
  const iconName = LABEL_ICONS[address.label] || 'location-outline';

  return (
    <Pressable
      onPress={() => onSelect?.(address)}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${address.label} address, ${address.line1}`}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={styles.topRow}>
        <View style={styles.leftBadgeRow}>
          <Ionicons
            name={selected ? 'radio-button-on' : 'radio-button-off'}
            size={20}
            color={selected ? COLORS.primary : COLORS.inkMuted}
          />
          <View style={styles.labelChip}>
            <Ionicons name={iconName} size={14} color={COLORS.primary} />
            <Text style={styles.labelText}>{address.label}</Text>
          </View>
          {address.isDefault ? (
            <View style={styles.defaultPill}>
              <Text style={styles.defaultText}>Default</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          {onEdit ? (
            <Pressable
              onPress={() => onEdit(address)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${address.label} address`}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
              <Ionicons name="create-outline" size={18} color={COLORS.inkSecondary} />
            </Pressable>
          ) : null}
          {onDelete ? (
            <Pressable
              onPress={() => onDelete(address)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${address.label} address`}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.line1}>{address.line1}</Text>
        {address.line2 ? <Text style={styles.line2}>{address.line2}</Text> : null}
        {address.landmark ? (
          <Text style={styles.landmark}>Landmark: {address.landmark}</Text>
        ) : null}
        <Text style={styles.cityPin}>
          {address.city} - {address.pincode}
        </Text>
      </View>
    </Pressable>
  );
}

export const AddressCard = React.memo(AddressCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.xs,
    ...SHADOWS.sm,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  leftBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 1,
    flexWrap: 'wrap',
  },
  labelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
  },
  labelText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  defaultPill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accentLight,
  },
  defaultText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.accent,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.full,
  },
  body: {
    paddingLeft: 28,
    gap: 2,
  },
  line1: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  line2: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  landmark: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkMuted,
  },
  cityPin: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.8,
  },
});
