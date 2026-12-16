import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { formatReadableTimestamp } from '../utils/formatters';

export function StatusTimeline({ timeline = [], currentStatus }) {
  return (
    <View style={styles.container}>
      {timeline.map((step, index) => {
        const isLast = index === timeline.length - 1;
        const isCurrent = step.status === currentStatus;
        const isCancelled = Boolean(step.isCancelled);

        return (
          <View key={step.status} style={styles.row}>
            <View style={styles.railCol}>
              <View
                style={[
                  styles.dot,
                  step.completed && styles.dotCompleted,
                  isCurrent && !isCancelled && styles.dotCurrent,
                  isCancelled && styles.dotCancelled,
                ]}>
                {step.completed ? (
                  <Ionicons
                    name={isCancelled ? 'close' : 'checkmark'}
                    size={12}
                    color={COLORS.white}
                  />
                ) : (
                  <View style={styles.dotHollow} />
                )}
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.line,
                    step.completed &&
                      timeline[index + 1]?.completed &&
                      !timeline[index + 1]?.isCancelled &&
                      styles.lineCompleted,
                  ]}
                />
              ) : null}
            </View>

            <View style={styles.content}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.title,
                    !step.completed && styles.titlePending,
                    isCurrent && !isCancelled && styles.titleCurrent,
                    isCancelled && styles.titleCancelled,
                  ]}>
                  {step.title}
                </Text>
                <Text style={styles.time}>
                  {step.completed ? formatReadableTimestamp(step.timestamp) : 'Pending'}
                </Text>
              </View>
              <Text style={styles.desc}>{step.description}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 62,
  },
  railCol: {
    width: 28,
    alignItems: 'center',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  dotCompleted: {
    backgroundColor: COLORS.success,
  },
  dotCurrent: {
    backgroundColor: COLORS.primary,
  },
  dotCancelled: {
    backgroundColor: COLORS.danger,
  },
  dotHollow: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  lineCompleted: {
    backgroundColor: COLORS.success,
  },
  content: {
    flex: 1,
    paddingLeft: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
    flex: 1,
  },
  titlePending: {
    color: COLORS.inkMuted,
  },
  titleCurrent: {
    color: COLORS.primary,
  },
  titleCancelled: {
    color: COLORS.danger,
  },
  time: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  desc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
});
