import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { Button } from './Button';

export function CouponInput({
  appliedCode = '',
  message = '',
  isValid = false,
  onApply,
  onRemove,
}) {
  const [inputCode, setInputCode] = useState(appliedCode || '');

  const handleApply = (codeOverride) => {
    const codeToTry = String(codeOverride ?? inputCode).trim().toUpperCase();
    setInputCode(codeToTry);
    onApply?.(codeToTry);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="pricetag-outline" size={18} color={COLORS.primary} />
          <Text style={TYPOGRAPHY.h3}>Apply Coupon</Text>
        </View>
        {appliedCode && isValid ? (
          <Pressable
            onPress={() => {
              setInputCode('');
              onRemove?.();
            }}
            accessibilityRole="button"
            accessibilityLabel="Remove applied coupon"
            hitSlop={10}>
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.inputRow}>
        <TextInput
          value={inputCode}
          onChangeText={(text) => setInputCode(text.toUpperCase())}
          placeholder="Enter NEARFIX50 or WELCOME10"
          placeholderTextColor={COLORS.inkMuted}
          autoCapitalize="characters"
          editable={!(appliedCode && isValid)}
          accessibilityLabel="Coupon code"
          style={[
            styles.input,
            appliedCode && isValid && styles.inputLocked,
          ]}
        />
        <Button
          title={appliedCode && isValid ? 'Applied' : 'Apply'}
          variant={appliedCode && isValid ? 'outline' : 'primary'}
          disabled={Boolean(appliedCode && isValid) || !inputCode.trim()}
          onPress={() => handleApply()}
          style={styles.applyBtn}
        />
      </View>

      {message ? (
        <Text style={[styles.msg, isValid ? styles.msgValid : styles.msgError]}>
          {message}
        </Text>
      ) : null}

      {!(appliedCode && isValid) ? (
        <View style={styles.hintsRow}>
          <Text style={styles.hintLabel}>Available:</Text>
          {['NEARFIX50', 'WELCOME10'].map((code) => (
            <Pressable
              key={code}
              onPress={() => handleApply(code)}
              accessibilityRole="button"
              accessibilityLabel={`Apply coupon ${code}`}
              style={({ pressed }) => [
                styles.hintChip,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.hintChipText}>{code}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  removeText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.ink,
  },
  inputLocked: {
    backgroundColor: COLORS.successLight,
    borderColor: COLORS.success,
    color: COLORS.success,
  },
  applyBtn: {
    minWidth: 92,
  },
  msg: {
    ...TYPOGRAPHY.caption,
  },
  msgValid: {
    color: COLORS.success,
  },
  msgError: {
    color: COLORS.danger,
  },
  hintsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  hintLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  hintChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primaryMuted,
  },
  hintChipText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
  },
  pressed: {
    opacity: 0.78,
  },
});
