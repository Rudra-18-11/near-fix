import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { RADIUS } from '../constants/spacing';
import { getBookingStatusLabel } from '../utils/formatters';

const STATUS_STYLE = {
  PENDING: { bg: COLORS.infoLight, fg: COLORS.info },
  PENDING_PAYMENT: { bg: COLORS.warningLight, fg: COLORS.warning },
  CONFIRMED: { bg: COLORS.infoLight, fg: COLORS.info },
  PROFESSIONAL_ON_THE_WAY: { bg: COLORS.warningLight, fg: COLORS.warning },
  IN_PROGRESS: { bg: COLORS.primaryLight, fg: COLORS.primary },
  COMPLETED: { bg: COLORS.successLight, fg: COLORS.success },
  CANCELLED: { bg: COLORS.dangerLight, fg: COLORS.danger },
  confirmed: { bg: COLORS.infoLight, fg: COLORS.info },
  pro_assigned: { bg: COLORS.primaryLight, fg: COLORS.primary },
  on_the_way: { bg: COLORS.warningLight, fg: COLORS.warning },
  arrived: { bg: COLORS.primaryLight, fg: COLORS.primaryDark },
  in_progress: { bg: COLORS.warningLight, fg: COLORS.warning },
  completed: { bg: COLORS.successLight, fg: COLORS.success },
  cancelled: { bg: COLORS.dangerLight, fg: COLORS.danger },
};

export function StatusBadge({ status }) {
  const colors = STATUS_STYLE[status] || STATUS_STYLE.confirmed;
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.fg }]}>{getBookingStatusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
