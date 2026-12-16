import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';
import { TYPOGRAPHY } from '../constants/typography';
import { Button } from './Button';

export function EmptyState({
  icon = 'cube-outline',
  title,
  subtitle,
  actionLabel,
  onActionPress,
}) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={44} color={COLORS.inkMuted} />
      <Text style={TYPOGRAPHY.h3}>{title}</Text>
      {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      {actionLabel && onActionPress ? (
        <Button title={actionLabel} onPress={onActionPress} style={styles.btn} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  sub: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    maxWidth: 280,
  },
  btn: {
    marginTop: SPACING.sm,
  },
});
