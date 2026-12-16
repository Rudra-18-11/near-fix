import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function VerifiedBadge({ label = 'Verified', compact = false }) {
  return (
    <View style={[styles.badge, compact && styles.compact]}>
      <Ionicons name="checkmark-circle" size={13} color={COLORS.primary} />
      {!compact ? <Text style={styles.text}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  compact: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
  },
  text: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
  },
});
