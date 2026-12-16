import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, TextInput, View } from 'react-native';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const OTP_LENGTH = 6;

export function OtpInput({ value = '', onChange, hasError = false, shakeKey = 0 }) {
  const inputRefs = useRef([]);
  const [shakeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (shakeKey > 0) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
    }
  }, [shakeAnim, shakeKey]);

  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] || '');

  const handleChangeAt = (index, text) => {
    const cleaned = text.replace(/\D/g, '');

    // Handle pasting a full/partial OTP string into any box
    if (cleaned.length > 1) {
      const next = cleaned.slice(0, OTP_LENGTH);
      onChange(next);
      const focusIdx = Math.min(next.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    onChange(nextDigits.join(''));

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index, e) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const nextDigits = [...digits];
      nextDigits[index - 1] = '';
      onChange(nextDigits.join(''));
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <Animated.View
      style={[
        styles.row,
        { transform: [{ translateX: shakeAnim }] },
      ]}>
      {digits.map((digit, index) => (
        <View
          key={`otp-box-${index}`}
          style={[
            styles.box,
            Boolean(digit) && styles.boxFilled,
            hasError && styles.boxError,
          ]}>
          <TextInput
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            value={digit}
            onChangeText={(text) => handleChangeAt(index, text)}
            onKeyPress={(e) => handleKeyPress(index, e)}
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            accessibilityLabel={`OTP digit ${index + 1}`}
            style={styles.input}
            selectTextOnFocus
          />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  box: {
    flex: 1,
    maxWidth: 52,
    height: 54,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  boxError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },
  input: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
    padding: 0,
  },
});
