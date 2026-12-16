import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const STEPS = [
  { step: 1, label: 'Pro' },
  { step: 2, label: 'Slot' },
  { step: 3, label: 'Address' },
  { step: 4, label: 'Review' },
  { step: 5, label: 'Pay' },
];

export function StepIndicator({ currentStep = 1 }) {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: STEPS.length, now: currentStep }}>
      {STEPS.map((item, index) => {
        const isDone = item.step < currentStep;
        const isActive = item.step === currentStep;
        const isLast = index === STEPS.length - 1;

        return (
          <React.Fragment key={item.step}>
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.circle,
                  isDone && styles.circleDone,
                  isActive && styles.circleActive,
                ]}>
                {isDone ? (
                  <Ionicons name="checkmark" size={14} color={COLORS.white} />
                ) : (
                  <Text
                    style={[
                      styles.num,
                      isActive && styles.numActive,
                    ]}>
                    {item.step}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.label,
                  (isDone || isActive) && styles.labelActive,
                ]}
                numberOfLines={1}>
                {item.label}
              </Text>
            </View>
            {!isLast ? (
              <View
                style={[
                  styles.line,
                  isDone && styles.lineDone,
                ]}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  circleDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  num: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  numActive: {
    color: COLORS.white,
  },
  label: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
  },
  labelActive: {
    color: COLORS.ink,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 4,
    marginBottom: 16,
  },
  lineDone: {
    backgroundColor: COLORS.success,
  },
});
