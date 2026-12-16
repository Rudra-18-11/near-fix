import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function AuthHeader({ icon = 'construct', title, subtitle }) {
  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Ionicons name={icon} size={28} color={COLORS.white} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  title: {
    ...TYPOGRAPHY.hero,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
});
