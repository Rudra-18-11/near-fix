import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

function OnboardingSlideBase({ item, width }) {
  const { height } = useWindowDimensions();
  const isSmallScreen = width < 360 || height < 680;
  const accentColor = COLORS[item.accentKey] || COLORS.primary;

  const ringSize = isSmallScreen ? 116 : 148;
  const circleSize = isSmallScreen ? 88 : 112;
  const iconSize = isSmallScreen ? 42 : 56;

  return (
    <View style={[styles.slide, { width }, isSmallScreen && styles.slideCompact]}>
      <View
        style={[
          styles.outerRing,
          {
            width: ringSize,
            height: ringSize,
            borderColor: COLORS.borderLight,
          },
        ]}>
        <View
          style={[
            styles.iconCircle,
            {
              width: circleSize,
              height: circleSize,
              backgroundColor: accentColor,
            },
          ]}>
          <Ionicons name={item.icon} size={iconSize} color={COLORS.white} />
        </View>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{item.badge}</Text>
      </View>
      <Text style={[styles.title, isSmallScreen && styles.titleCompact]}>
        {item.title}
      </Text>
      <Text style={styles.subtitle}>{item.subtitle}</Text>
    </View>
  );
}

export const OnboardingSlide = React.memo(OnboardingSlideBase);

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    gap: SPACING.md,
  },
  slideCompact: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  outerRing: {
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    ...SHADOWS.md,
  },
  iconCircle: {
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  title: {
    ...TYPOGRAPHY.hero,
    textAlign: 'center',
  },
  titleCompact: {
    ...TYPOGRAPHY.h1,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
    textAlign: 'center',
  },
});
