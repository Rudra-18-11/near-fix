import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';
import { TYPOGRAPHY } from '../constants/typography';

export function Loader({ label = 'Loading...', fullScreen = true }) {
  return (
    <View style={[styles.container, !fullScreen && styles.inline]}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      {label ? <Text style={TYPOGRAPHY.caption}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xxxl,
  },
  inline: {
    flex: 0,
    backgroundColor: 'transparent',
    paddingVertical: SPACING.xl,
  },
});
