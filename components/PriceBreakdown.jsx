import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';

export function PriceBreakdown({
  serviceCharge = 0,
  visitFee = 0,
  gstAmount = 0,
  discount = 0,
  couponCode = null,
  total = 0,
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Price Breakdown</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Service charge</Text>
        <Text style={styles.val}>{formatCurrency(serviceCharge)}</Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Professional visit fee</Text>
        <Text style={styles.val}>
          {visitFee > 0 ? formatCurrency(visitFee) : 'Free'}
        </Text>
      </View>

      {discount > 0 ? (
        <View style={styles.row}>
          <Text style={styles.discountLabel}>
            Coupon discount{couponCode ? ` (${couponCode})` : ''}
          </Text>
          <Text style={styles.discountVal}>-{formatCurrency(discount)}</Text>
        </View>
      ) : null}

      <View style={styles.row}>
        <Text style={styles.label}>Taxes & GST (18%)</Text>
        <Text style={styles.val}>{formatCurrency(gstAmount)}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.totalLabel}>Total Payable</Text>
        <Text style={styles.totalVal}>{formatCurrency(total)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  heading: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  val: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  discountLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.success,
  },
  discountVal: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.success,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.xs,
  },
  totalLabel: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  totalVal: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
});
