import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function DateCardBase({ item, selected, onSelect }) {
  return (
    <Pressable
      onPress={() => onSelect(item)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={item.displayLabel}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}>
      <Text
        style={[styles.dayName, selected && styles.textSelected]}
        numberOfLines={1}>
        {item.dayName}
      </Text>
      <Text style={[styles.dateNum, selected && styles.textSelected]}>
        {item.dateNum}
      </Text>
      <Text style={[styles.month, selected && styles.monthSelected]}>
        {item.monthLabel}
      </Text>
    </Pressable>
  );
}

const DateCard = React.memo(DateCardBase);

export function DateStrip({ dates = [], selectedIso, onSelect }) {
  const renderItem = useCallback(
    ({ item }) => (
      <DateCard
        item={item}
        selected={item.iso === selectedIso}
        onSelect={onSelect}
      />
    ),
    [onSelect, selectedIso],
  );

  return (
    <FlatList
      data={dates}
      horizontal
      keyExtractor={(item) => item.iso}
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.list}
      ItemSeparatorComponent={() => <View style={styles.sep} />}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingVertical: SPACING.xs,
  },
  sep: {
    width: SPACING.sm,
  },
  card: {
    width: 72,
    minHeight: 82,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.sm,
    gap: 2,
  },
  cardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayName: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  dateNum: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  month: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
  textSelected: {
    color: COLORS.white,
  },
  monthSelected: {
    color: COLORS.primaryLight,
  },
  pressed: {
    opacity: 0.85,
  },
});
