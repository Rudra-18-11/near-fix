import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function SectionHeader({ title, subtitle, actionLabel, onActionPress }) {
  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        <Text style={TYPOGRAPHY.h2}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={styles.actionBtn}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  textCol: {
    flex: 1,
  },
  sub: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  actionBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: SPACING.sm,
  },
  action: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
});
