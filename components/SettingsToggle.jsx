import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function SettingsToggleBase({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled = false,
  showDivider = true,
}) {
  return (
    <View style={[styles.row, showDivider && styles.divider]}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={18} color={COLORS.primary} />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <Switch
        value={Boolean(value)}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={title}
        trackColor={{ false: COLORS.border, true: COLORS.primaryMuted }}
        thumbColor={value ? COLORS.primary : COLORS.surface}
      />
    </View>
  );
}

export const SettingsToggle = React.memo(SettingsToggleBase);

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconWrap: {
    width: SPACING.xxxl + SPACING.xs,
    height: SPACING.xxxl + SPACING.xs,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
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
});
