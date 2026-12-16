import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthHeader } from '../../components/AuthHeader';
import { Button } from '../../components/Button';
import { OtpInput } from '../../components/OtpInput';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { isValidOtp, normalizeIndianPhone } from '../../utils/validators';

const RESEND_SECONDS = 30;

function formatMaskedPhone(rawPhone) {
  const digits = normalizeIndianPhone(rawPhone);
  if (digits.length < 4) return '+91 ••••••••••';
  return `+91 ••••••${digits.slice(-4)}`;
}

export default function OtpVerificationScreen() {
  const { phone } = useLocalSearchParams();
  const { verifyOtp, sendOtp } = useAuth();
  const submittingRef = useRef(false);

  const cleanPhone = useMemo(
    () => normalizeIndianPhone(Array.isArray(phone) ? phone[0] : phone || '9845012345'),
    [phone]
  );

  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (submittingRef.current) return;
    setErrorMsg('');

    const trimmedOtp = otp.trim();
    if (!isValidOtp(trimmedOtp)) {
      setErrorMsg('Enter the 6-digit OTP sent to your mobile number.');
      setShakeKey((k) => k + 1);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await verifyOtp({ phone: cleanPhone, otp: trimmedOtp });
      router.replace('/(tabs)');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Verification failed. Please try again.';
      setErrorMsg(msg);
      setShakeKey((k) => k + 1);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setErrorMsg('');
    setResending(true);
    try {
      await sendOtp({ phone: cleanPhone });
      setCountdown(RESEND_SECONDS);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || 'Unable to resend OTP right now.'
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <AuthHeader
            icon="shield-checkmark"
            title="Verify mobile number"
            subtitle={`Enter the 6-digit code sent to ${formatMaskedPhone(cleanPhone)}. (Demo OTP: 123456)`}
          />

          {errorMsg ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (errorMsg) setErrorMsg('');
            }}
            hasError={Boolean(errorMsg)}
            shakeKey={shakeKey}
          />

          <Button
            title="Verify & Continue"
            onPress={handleVerify}
            loading={submitting}
            disabled={submitting}
          />

          <View style={styles.resendRow}>
            {countdown > 0 ? (
              <Text style={styles.countdownText}>
                Resend OTP available in {countdown}s
              </Text>
            ) : (
              <Pressable
                onPress={handleResend}
                disabled={resending}
                accessibilityRole="button"
                accessibilityLabel="Resend OTP"
                style={styles.resendBtn}>
                <Text style={styles.resendText}>
                  {resending ? 'Sending OTP...' : 'Resend OTP'}
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    flex: 1,
  },
  resendRow: {
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  countdownText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  resendBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  resendText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
});
