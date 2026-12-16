import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { getBookingStatusLabel, getTicketStatusLabel } from '../utils/formatters';

const STATUS_STYLE = {
  PENDING: { bg: COLORS.infoLight, fg: COLORS.info },
  PENDING_PAYMENT: { bg: COLORS.warningLight, fg: COLORS.warning },
  CONFIRMED: { bg: COLORS.infoLight, fg: COLORS.info },
  PROFESSIONAL_ON_THE_WAY: { bg: COLORS.warningLight, fg: COLORS.warning },
  IN_PROGRESS: { bg: COLORS.primaryLight, fg: COLORS.primary },
  COMPLETED: { bg: COLORS.successLight, fg: COLORS.success },
  CANCELLED: { bg: COLORS.dangerLight, fg: COLORS.danger },
  OPEN: { bg: COLORS.infoLight, fg: COLORS.info },
  RESOLVED: { bg: COLORS.successLight, fg: COLORS.success },
  confirmed: { bg: COLORS.infoLight, fg: COLORS.info },
  pro_assigned: { bg: COLORS.primaryLight, fg: COLORS.primary },
  on_the_way: { bg: COLORS.warningLight, fg: COLORS.warning },
  arrived: { bg: COLORS.primaryLight, fg: COLORS.primaryDark },
  in_progress: { bg: COLORS.warningLight, fg: COLORS.warning },
  completed: { bg: COLORS.successLight, fg: COLORS.success },
  cancelled: { bg: COLORS.dangerLight, fg: COLORS.danger },
};

export function StatusBadge({ status, variant = 'booking', label }) {
  const colors = STATUS_STYLE[status] || STATUS_STYLE.confirmed;
  const displayLabel =
    label ||
    (variant === 'ticket'
      ? getTicketStatusLabel(status)
      : getBookingStatusLabel(status));

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.fg }]}>{displayLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  text: {
    ...TYPOGRAPHY.micro,
  },
});
