import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { StatusBadge } from './StatusBadge';

function formatTicketDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function TicketCardBase({ ticket }) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <StatusBadge status={ticket.status} variant="ticket" />
        <Text style={styles.ticketId}>#{ticket.id}</Text>
      </View>

      <Text style={styles.subject}>{ticket.subject}</Text>
      <Text style={styles.message} numberOfLines={3}>
        {ticket.message}
      </Text>

      {ticket.bookingId ? (
        <View style={styles.bookingTag}>
          <Ionicons name="receipt-outline" size={14} color={COLORS.primary} />
          <Text style={styles.bookingTagText}>
            Related booking: #{ticket.bookingId}
          </Text>
        </View>
      ) : null}

      {ticket.lastReply ? (
        <View style={styles.replyBox}>
          <Text style={styles.replyLabel}>Support update</Text>
          <Text style={styles.replyText}>{ticket.lastReply}</Text>
        </View>
      ) : null}

      <Text style={styles.dateText}>
        Created {formatTicketDate(ticket.createdAt)}
      </Text>
    </View>
  );
}

export const TicketCard = React.memo(TicketCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  ticketId: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkMuted,
  },
  subject: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  message: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  bookingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primaryLight,
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  bookingTagText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  replyBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.xs / 2,
  },
  replyLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  replyText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
  },
  dateText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
});
