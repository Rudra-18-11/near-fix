import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

function OfferBannerBase({ offer, width, onPress }) {
  const bgPrimary = COLORS[offer.gradientKeys?.[0]] || COLORS.primary;
  const bgAccent = COLORS[offer.gradientKeys?.[1]] || COLORS.primaryDark;

  return (
    <Pressable
      onPress={() => onPress?.(offer)}
      accessibilityRole="button"
      accessibilityLabel={`Offer ${offer.title}, code ${offer.code}`}
      style={({ pressed }) => [
        styles.card,
        { width, backgroundColor: bgPrimary },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.decorCircle, { backgroundColor: bgAccent }]} />
      <View style={styles.topRow}>
        <View style={styles.codePill}>
          <Ionicons name="pricetag" size={12} color={COLORS.white} />
          <Text style={styles.codeText}>{offer.code}</Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {offer.title}
      </Text>
      <Text style={styles.subtitle} numberOfLines={2}>
        {offer.subtitle}
      </Text>
    </Pressable>
  );
}

export const OfferBanner = React.memo(OfferBannerBase);

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.xs,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 132,
    justifyContent: 'center',
    ...SHADOWS.md,
  },
  pressed: {
    opacity: 0.93,
  },
  decorCircle: {
    position: 'absolute',
    right: -28,
    top: -28,
    width: 120,
    height: 120,
    borderRadius: RADIUS.full,
    opacity: 0.45,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  codeText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.white,
    letterSpacing: 0.6,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.white,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
  },
});
