import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ColorPicker } from '../../components/ColorPicker';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Input } from '../../components/Input';
import { MenuItem } from '../../components/MenuItem';
import { OtpInput } from '../../components/OtpInput';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { userService } from '../../services/userService';
import {
  isValidEmail,
  isValidOtp,
  isValidPhone,
  normalizeIndianPhone,
} from '../../utils/validators';

const SAFE_EDGES = ['bottom'];

function maskPhone(phone) {
  const digits = normalizeIndianPhone(phone);
  if (digits.length < 4) return `+91 ${digits}`;
  return `+91 ••••••${digits.slice(-4)}`;
}

export default function EditProfileScreen() {
  const navigation = useNavigation();
  const { user, updateUserProfile } = useAuth();

  const initialName = user?.name?.trim() || '';
  const initialPhone = normalizeIndianPhone(user?.phone || '');
  const initialEmail = user?.email?.trim() || '';
  const initialColor = user?.avatarColor || COLORS.primary;

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [email, setEmail] = useState(initialEmail);
  const [avatarColor, setAvatarColor] = useState(initialColor);

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpError, setOtpError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const [discardVisible, setDiscardVisible] = useState(false);
  const pendingActionRef = useRef(null);
  const allowExitRef = useRef(false);

  const trimmedName = name.trim();
  const normalizedPhone = normalizeIndianPhone(phone);
  const trimmedEmail = email.trim();

  const isDirty = useMemo(
    () =>
      trimmedName !== initialName ||
      normalizedPhone !== initialPhone ||
      trimmedEmail !== initialEmail ||
      avatarColor !== initialColor,
    [
      avatarColor,
      initialColor,
      initialEmail,
      initialName,
      initialPhone,
      normalizedPhone,
      trimmedEmail,
      trimmedName,
    ],
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (allowExitRef.current || !isDirty || isSaving) {
        return;
      }
      e.preventDefault();
      pendingActionRef.current = e.data.action;
      setDiscardVisible(true);
    });
    return unsubscribe;
  }, [isDirty, isSaving, navigation]);

  useEffect(() => {
    if (!otpModalVisible || resendSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpModalVisible, resendSeconds]);

  const validateFields = () => {
    const nextErrors = {};
    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter your full name (at least 2 characters)';
    }
    if (!isValidPhone(normalizedPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number';
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const commitSave = async () => {
    setIsSaving(true);
    setApiError('');
    setSaveSuccess(false);

    try {
      const updated = await userService.updateProfile({
        name: trimmedName,
        phone: normalizedPhone,
        email: trimmedEmail,
        avatarColor,
      });
      await updateUserProfile(updated);
      setSaveSuccess(true);
      allowExitRef.current = true;
      router.back();
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to save changes. Check your connection and retry.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePress = async () => {
    if (isSaving || !isDirty) return;
    setApiError('');
    if (!validateFields()) return;

    const phoneChanged = normalizedPhone !== initialPhone;
    if (phoneChanged) {
      setIsSaving(true);
      try {
        await authService.sendOtp({ phone: normalizedPhone });
        setOtpValue('');
        setOtpError('');
        setResendSeconds(30);
        setOtpModalVisible(true);
      } catch (err) {
        setApiError(
          err?.response?.data?.message ||
            err?.message ||
            'Could not send verification OTP to the new number.',
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

    await commitSave();
  };

  const handleVerifyPhoneOtp = async () => {
    if (isVerifyingOtp) return;
    if (!isValidOtp(otpValue)) {
      setOtpError('Enter the 6-digit OTP (use 123456 in mock mode)');
      setShakeKey((k) => k + 1);
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError('');
    try {
      await authService.verifyOtp({ phone: normalizedPhone, otp: otpValue });
      setOtpModalVisible(false);
      await commitSave();
    } catch (err) {
      setOtpError(
        err?.response?.data?.message ||
          err?.message ||
          'Invalid OTP. Try 123456.',
      );
      setShakeKey((k) => k + 1);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0 || isVerifyingOtp) return;
    setOtpError('');
    try {
      await authService.sendOtp({ phone: normalizedPhone });
      setResendSeconds(30);
    } catch (err) {
      setOtpError(err?.message || 'Unable to resend OTP right now.');
    }
  };

  const handleDiscardConfirm = () => {
    allowExitRef.current = true;
    setDiscardVisible(false);
    if (pendingActionRef.current) {
      navigation.dispatch(pendingActionRef.current);
      pendingActionRef.current = null;
    } else {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {apiError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
              <Text style={styles.errorText}>{apiError}</Text>
              <Pressable
                onPress={handleSavePress}
                accessibilityRole="button"
                accessibilityLabel="Retry saving profile"
                style={styles.retryPill}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          {saveSuccess ? (
            <View style={styles.successBanner}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
              <Text style={styles.successText}>Profile updated.</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Input
              label="Full name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="Enter your full name"
              leftIcon="person-outline"
              error={errors.name}
              autoCapitalize="words"
            />

            <Input
              label="Mobile number (+91)"
              value={phone}
              onChangeText={(text) => {
                setPhone(text.replace(/[^\d]/g, '').slice(0, 10));
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
              }}
              placeholder="10-digit mobile number"
              leftIcon="call-outline"
              keyboardType="phone-pad"
              maxLength={10}
              error={errors.phone}
            />

            {normalizedPhone !== initialPhone ? (
              <Text style={styles.hintText}>
                Changing your phone number requires OTP verification.
              </Text>
            ) : null}

            <Input
              label="Email address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="you@example.com (optional)"
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            <ColorPicker value={avatarColor} onChange={setAvatarColor} />

            <Button
              label="Save changes"
              loading={isSaving}
              disabled={!isDirty || isSaving}
              onPress={handleSavePress}
            />
          </View>

          <View style={styles.securityCard}>
            <MenuItem
              icon="lock-closed-outline"
              title="Change password"
              subtitle="Update your account password"
              showDivider={false}
              onPress={() => router.push('/profile/change-password')}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={otpModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isVerifyingOtp) setOtpModalVisible(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.otpCard}>
            <Text style={styles.otpTitle}>Verify new mobile number</Text>
            <Text style={styles.otpSubtitle}>
              Enter the 6-digit OTP sent to {maskPhone(normalizedPhone)} (mock: 123456)
            </Text>

            <OtpInput
              value={otpValue}
              onChange={(val) => {
                setOtpValue(val);
                if (otpError) setOtpError('');
              }}
              hasError={Boolean(otpError)}
              shakeKey={shakeKey}
            />

            {otpError ? <Text style={styles.otpError}>{otpError}</Text> : null}

            <Pressable
              onPress={handleResendOtp}
              disabled={resendSeconds > 0 || isVerifyingOtp}
              accessibilityRole="button"
              accessibilityLabel="Resend OTP"
              style={styles.resendBtn}>
              <Text
                style={[
                  styles.resendText,
                  resendSeconds > 0 && styles.resendDisabled,
                ]}>
                {resendSeconds > 0
                  ? `Resend OTP in ${resendSeconds}s`
                  : 'Resend OTP'}
              </Text>
            </Pressable>

            <View style={styles.otpActions}>
              <Button
                label="Cancel"
                variant="secondary"
                disabled={isVerifyingOtp}
                onPress={() => setOtpModalVisible(false)}
                style={styles.otpBtn}
              />
              <Button
                label="Verify & Save"
                loading={isVerifyingOtp}
                disabled={isVerifyingOtp}
                onPress={handleVerifyPhoneOtp}
                style={styles.otpBtn}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={discardVisible}
        title="Discard unsaved changes?"
        message="You have unsaved edits to your profile details. Leave without saving?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onCancel={() => {
          pendingActionRef.current = null;
          setDiscardVisible(false);
        }}
        onConfirm={handleDiscardConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    flex: 1,
  },
  retryPill: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
  },
  retryText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  successText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.success,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  hintText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    marginTop: -SPACING.xs,
  },
  securityCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  otpCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    gap: SPACING.md,
    ...SHADOWS.lg,
  },
  otpTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  otpSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  otpError: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    textAlign: 'center',
  },
  resendBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  resendDisabled: {
    color: COLORS.inkMuted,
  },
  otpActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  otpBtn: {
    flex: 1,
  },
});
