import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';
import { TYPOGRAPHY } from '../constants/typography';

export function BookingTimeline({ timeline, currentStatus }) {
  return (
    <View style={styles.container}>
      {timeline.map((step, index) => {
        const isLast = index === timeline.length - 1;
        const isCurrent = step.status === currentStatus;
        return (
          <View key={step.status} style={styles.row}>
            <View style={styles.railCol}>
              <View
                style={[
                  styles.dot,
                  step.completed && styles.dotCompleted,
                  isCurrent && styles.dotCurrent,
                ]}>
                {step.completed ? (
                  <Ionicons name="checkmark" size={12} color={COLORS.white} />
                ) : (
                  <View style={styles.dotHollow} />
                )}
              </View>
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    step.completed && timeline[index + 1]?.completed && styles.lineCompleted,
                  ]}
                />
              )}
            </View>

            <View style={styles.content}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.title,
                    !step.completed && { color: COLORS.inkMuted },
                    isCurrent && { color: COLORS.primary },
                  ]}>
                  {step.title}
                </Text>
                <Text style={styles.time}>{step.timestamp}</Text>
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
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  railCol: {
    alignItems: 'center',
    width: 24,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: COLORS.success,
  },
  dotCurrent: {
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.primaryMuted,
  },
  dotHollow: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.white,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 26,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  lineCompleted: {
    backgroundColor: COLORS.success,
  },
  content: {
    flex: 1,
    paddingBottom: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...TYPOGRAPHY.bodySemi,
  },
  time: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
  desc: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
});
