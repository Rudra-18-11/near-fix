import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const PERIODS = [
  { key: 'Morning', icon: 'sunny-outline' },
  { key: 'Afternoon', icon: 'partly-sunny-outline' },
  { key: 'Evening', icon: 'moon-outline' },
];

function SlotChipBase({ slot, selected, onSelect }) {
  const disabled = !slot.available;
  return (
    <Pressable
      onPress={() => !disabled && onSelect(slot)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={`${slot.label}${disabled ? ', unavailable' : ''}`}
      style={({ pressed }) => [
        styles.slotBtn,
        selected && styles.slotSelected,
        disabled && styles.slotDisabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text
        style={[
          styles.slotText,
          selected && styles.slotTextSelected,
          disabled && styles.slotTextDisabled,
        ]}>
        {slot.label}
      </Text>
      {disabled ? (
        <Text style={styles.reasonText}>
          {slot.reason === 'past' ? 'Passed' : 'Booked'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const SlotChip = React.memo(SlotChipBase);

export function TimeSlotGrid({ slots = [], selectedSlotId, onSelect }) {
  const availableCount = slots.filter((s) => s.available).length;

  if (slots.length === 0 || availableCount === 0) {
    return (
      <View style={styles.emptyBox}>
        <Ionicons name="time-outline" size={28} color={COLORS.inkMuted} />
        <Text style={TYPOGRAPHY.h3}>No slots left for this day</Text>
        <Text style={styles.emptySub}>
          Please choose another date from the strip above.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {PERIODS.map(({ key, icon }) => {
        const groupSlots = slots.filter((s) => s.period === key);
        if (groupSlots.length === 0) return null;

        return (
          <View key={key} style={styles.group}>
            <View style={styles.groupHeader}>
              <Ionicons name={icon} size={16} color={COLORS.inkSecondary} />
              <Text style={styles.groupTitle}>{key}</Text>
            </View>
            <View style={styles.grid}>
              {groupSlots.map((slot) => (
                <SlotChip
                  key={slot.id}
                  slot={slot}
                  selected={slot.id === selectedSlotId}
                  onSelect={onSelect}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: SPACING.lg,
  },
  group: {
    gap: SPACING.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  groupTitle: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  slotBtn: {
    minWidth: '31%',
    flexGrow: 1,
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  slotDisabled: {
    backgroundColor: COLORS.borderLight,
    borderColor: COLORS.borderLight,
  },
  slotText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  slotTextSelected: {
    color: COLORS.primaryDark,
  },
  slotTextDisabled: {
    color: COLORS.inkMuted,
    textDecorationLine: 'line-through',
  },
  reasonText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptySub: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    color: COLORS.inkSecondary,
  },
  pressed: {
    opacity: 0.8,
  },
});
