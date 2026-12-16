import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function Input({
  label,
  error,
  leftIcon,
  rightIcon,
  prefix,
  secureTextEntry = false,
  multiline = false,
  style,
  inputStyle,
  ...rest
}) {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          error && styles.fieldError,
        ]}>
        {leftIcon}
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          placeholderTextColor={COLORS.inkMuted}
          secureTextEntry={secureTextEntry ? hidden : false}
          multiline={multiline}
          style={[styles.input, multiline && styles.inputMultiline, inputStyle]}
          {...rest}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.toggleBtn}>
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={18}
              color={COLORS.inkMuted}
            />
          </Pressable>
        ) : (
          rightIcon
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.ink,
    fontWeight: '600',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    minHeight: 76,
  },
  fieldError: {
    borderColor: COLORS.danger,
  },
  prefix: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.inkSecondary,
    paddingRight: SPACING.xs,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    padding: 0,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    minHeight: 54,
  },
  toggleBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    ...TYPOGRAPHY.micro,
    color: COLORS.danger,
  },
});
