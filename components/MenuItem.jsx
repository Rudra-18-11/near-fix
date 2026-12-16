import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function MenuItemBase({
  icon,
  title,
  subtitle,
  value,
  onPress,
  tone = 'default',
  showDivider = true,
  accessibilityLabel,
}) {
  const isDanger = tone === 'danger';
  const iconBg = isDanger ? COLORS.dangerLight : COLORS.primaryLight;
  const iconColor = isDanger ? COLORS.danger : COLORS.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.divider,
        pressed && onPress && styles.pressed,
      ]}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>

      <View style={styles.content}>
        <Text
          style={[styles.title, isDanger && styles.dangerTitle]}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}

      {onPress ? (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={isDanger ? COLORS.danger : COLORS.inkMuted}
        />
      ) : null}
    </Pressable>
  );
}

export const MenuItem = React.memo(MenuItemBase);

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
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
  dangerTitle: {
    color: COLORS.danger,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  value: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkMuted,
  },
  pressed: {
    backgroundColor: COLORS.background,
  },
});
