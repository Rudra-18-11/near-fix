import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { userService } from '../../services/userService';
import { isValidPassword, passwordStrength } from '../../utils/validators';

const SAFE_EDGES = ['bottom'];

const STRENGTH_COLOR = {
  weak: COLORS.danger,
  fair: COLORS.warning,
  strong: COLORS.success,
};

export default function ChangePasswordScreen() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(
    () => passwordStrength(newPassword),
    [newPassword],
  );
  const strengthColor = STRENGTH_COLOR[strength.label] || COLORS.danger;

  const validate = () => {
    const next = {};
    if (!currentPassword.trim()) {
      next.currentPassword = 'Enter your current password';
    }
    if (!isValidPassword(newPassword)) {
      next.newPassword =
        'Use at least 6 characters including letters and a number';
    } else if (newPassword === currentPassword) {
      next.newPassword =
        'New password must be different from your current password';
    }
    if (confirmPassword !== newPassword) {
      next.confirmPassword = 'Passwords do not match';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setApiError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await userService.changePassword({
        currentPassword: currentPassword.trim(),
        newPassword,
      });
      Alert.alert(
        'Password updated',
        'Your password has been changed successfully.',
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to change password right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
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
            </View>
          ) : null}

          <View style={styles.card}>
            <Input
              label="Current password"
              value={currentPassword}
              onChangeText={(text) => {
                setCurrentPassword(text);
                if (errors.currentPassword) {
                  setErrors((prev) => ({ ...prev, currentPassword: '' }));
                }
              }}
              placeholder="Enter current password"
              leftIcon="lock-closed-outline"
              secureTextEntry
              error={errors.currentPassword}
            />

            <Input
              label="New password"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (errors.newPassword) {
                  setErrors((prev) => ({ ...prev, newPassword: '' }));
                }
              }}
              placeholder="At least 6 characters with a number"
              leftIcon="key-outline"
              secureTextEntry
              error={errors.newPassword}
            />

            {newPassword.length > 0 ? (
              <View style={styles.strengthBox}>
                <View style={styles.strengthTrack}>
                  {[1, 2, 3, 4].map((step) => (
                    <View
                      key={step}
                      style={[
                        styles.strengthBar,
                        {
                          backgroundColor:
                            step <= strength.score
                              ? strengthColor
                              : COLORS.border,
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[styles.strengthLabel, { color: strengthColor }]}>
                  Strength: {strength.label}
                </Text>
              </View>
            ) : null}

            <Input
              label="Confirm new password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              placeholder="Re-enter new password"
              leftIcon="checkmark-circle-outline"
              secureTextEntry
              error={errors.confirmPassword}
            />

            <Button
              label="Update password"
              loading={isSubmitting}
              disabled={isSubmitting}
              onPress={handleSubmit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  strengthBox: {
    gap: SPACING.xs,
    marginTop: -SPACING.xs,
  },
  strengthTrack: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  strengthBar: {
    flex: 1,
    height: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  strengthLabel: {
    ...TYPOGRAPHY.captionBold,
    textTransform: 'capitalize',
  },
});
