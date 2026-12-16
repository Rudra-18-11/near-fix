import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { Button } from './Button';

const SORT_OPTIONS = [
  { id: 'popularity', label: 'Popularity' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'rating', label: 'Highest Rated' },
];

const RATING_OPTIONS = [
  { value: 0, label: 'All Ratings' },
  { value: 4.5, label: '4.5★ & above' },
  { value: 4.0, label: '4.0★ & above' },
  { value: 3.5, label: '3.5★ & above' },
];

export function FilterSheet({
  visible,
  sortBy,
  minRating,
  onApply,
  onReset,
  onClose,
}) {
  const [draftSort, setDraftSort] = useState(sortBy);
  const [draftRating, setDraftRating] = useState(minRating);
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible && !wasVisible) {
    setWasVisible(true);
    setDraftSort(sortBy);
    setDraftRating(minRating);
  } else if (!visible && wasVisible) {
    setWasVisible(false);
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={TYPOGRAPHY.h2}>Sort & Filter</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.ink} />
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>Sort By</Text>
          <View style={styles.list}>
            {SORT_OPTIONS.map((opt) => {
              const active = draftSort === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setDraftSort(opt.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={[styles.optionRow, active && styles.optionActive]}>
                  <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                    {opt.label}
                  </Text>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? COLORS.primary : COLORS.inkMuted}
                  />
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Minimum Rating</Text>
          <View style={styles.ratingGrid}>
            {RATING_OPTIONS.map((opt) => {
              const active = draftRating === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setDraftRating(opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={[styles.ratingPill, active && styles.ratingPillActive]}>
                  <Text style={[styles.ratingText, active && styles.ratingTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footer}>
            <Button
              title="Reset"
              variant="outline"
              onPress={() => {
                onReset?.();
                onClose();
              }}
              style={styles.halfBtn}
            />
            <Button
              title="Apply"
              onPress={() => {
                onApply?.({ sortBy: draftSort, minRating: draftRating });
                onClose();
              }}
              style={styles.halfBtn}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
  },
  list: {
    gap: SPACING.xs,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  optionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  optionLabel: {
    ...TYPOGRAPHY.bodyMedium,
  },
  optionLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  ratingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  ratingPill: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  ratingPillActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  ratingText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  ratingTextActive: {
    color: COLORS.primary,
  },
  footer: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  halfBtn: {
    flex: 1,
  },
});
