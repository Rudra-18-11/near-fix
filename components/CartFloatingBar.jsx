import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { RADIUS, SPACING } from '../constants/spacing';
import { SHADOWS } from '../constants/theme';
import { useBooking } from '../hooks/useBooking';
import { formatCurrency } from '../utils/formatters';

export function CartFloatingBar({ bottomOffset = 16 }) {
  const { cartCount, cartSubtotal } = useBooking();
  if (cartCount === 0) return null;

  return (
    <View style={[styles.wrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
      <Pressable
        onPress={() => router.push('/booking/confirm')}
        style={({ pressed }) => [styles.bar, pressed && { opacity: 0.92 }]}>
        <View>
          <Text style={styles.count}>
            {cartCount} {cartCount === 1 ? 'service' : 'services'} •{' '}
            {formatCurrency(cartSubtotal)}
          </Text>
          <Text style={styles.sub}>Select professional, slot & address</Text>
        </View>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Book Now</Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
  },
  bar: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.lg,
  },
  count: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 15,
  },
  sub: {
    color: COLORS.primaryMuted,
    fontSize: 11,
    marginTop: 1,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  ctaText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
  },
});
