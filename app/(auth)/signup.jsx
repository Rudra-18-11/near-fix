import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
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
import { Input } from '../../components/Input';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  normalizeIndianPhone,
  passwordStrength,
  validateSignupForm,
} from '../../utils/validators';

export default function SignupScreen() {
  const { signup } = useAuth();
  const submittingRef = useRef(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => passwordStrength(password), [password]);

  const strengthColor =
    strength.score === 1
      ? COLORS.danger
      : strength.score === 2
        ? COLORS.warning
        : strength.score === 3
          ? COLORS.success
          : COLORS.border;

  const handleSignup = async () => {
    if (submittingRef.current) return;
    setApiError('');

    const payload = {
      name: name.trim(),
      phone: normalizeIndianPhone(phone),
      email: email.trim(),
      password: password.trim(),
      confirmPassword: confirmPassword.trim(),
      acceptedTerms,
    };

    const fieldErrors = validateSignupForm(payload);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await signup({
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
        password: payload.password,
      });
      router.push({
        pathname: '/(auth)/otp',
        params: { phone: payload.phone },
      });
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to create your account. Please try again.';
      setApiError(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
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
            icon="person-add-outline"
            title="Create your account"
            subtitle="Verify your mobile number once to unlock instant home-service bookings."
          />

          {apiError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
              <Text style={styles.errorBannerText}>{apiError}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              label="Full Name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="Aarav Mehta"
              error={errors.name}
              leftIcon={<Ionicons name="person-outline" size={18} color={COLORS.inkMuted} />}
            />

            <Input
              label="Mobile Number"
              value={phone}
              onChangeText={(text) => {
                setPhone(text.replace(/\D/g, '').slice(0, 10));
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
              }}
              prefix="+91"
              placeholder="9845012345"
              keyboardType="number-pad"
              maxLength={10}
              error={errors.phone}
            />

            <Input
              label="Email Address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="aarav@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
              leftIcon={<Ionicons name="mail-outline" size={18} color={COLORS.inkMuted} />}
            />

            <View style={styles.passwordGroup}>
              <Input
                label="Password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="Minimum 6 characters"
                secureTextEntry
                error={errors.password}
                leftIcon={
                  <Ionicons name="lock-closed-outline" size={18} color={COLORS.inkMuted} />
                }
              />
              {password.length > 0 ? (
                <View style={styles.strengthWrap}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3].map((step) => (
                      <View
                        key={step}
                        style={[
                          styles.strengthBar,
                          {
                            backgroundColor:
                              strength.score >= step ? strengthColor : COLORS.border,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthText, { color: strengthColor }]}>
                    {strength.label}: {strength.hint}
                  </Text>
                </View>
              ) : null}
            </View>

            <Input
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              placeholder="Re-enter your password"
              secureTextEntry
              error={errors.confirmPassword}
              leftIcon={
                <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.inkMuted} />
              }
            />

            <View>
              <Pressable
                onPress={() => {
                  setAcceptedTerms((prev) => !prev);
                  if (errors.acceptedTerms) {
                    setErrors((prev) => ({ ...prev, acceptedTerms: '' }));
                  }
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms }}
                accessibilityLabel="Accept Terms and Conditions"
                style={styles.termsRow}>
                <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
                  {acceptedTerms ? (
                    <Ionicons name="checkmark" size={14} color={COLORS.white} />
                  ) : null}
                </View>
                <Text style={styles.termsText}>
                  I agree to the NearFix Terms & Conditions and Privacy Policy.
                </Text>
              </Pressable>
              {errors.acceptedTerms ? (
                <Text style={styles.termsError}>{errors.acceptedTerms}</Text>
              ) : null}
            </View>

            <Button
              title="Send OTP"
              onPress={handleSignup}
              loading={submitting}
              disabled={submitting}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go to sign in"
                style={styles.loginTouch}>
                <Text style={styles.loginLink}>Sign In</Text>
              </Pressable>
            </Link>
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
    padding: SPACING.xl,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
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
  errorBannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    flex: 1,
  },
  form: {
    gap: SPACING.md,
  },
  passwordGroup: {
    gap: SPACING.xs,
  },
  strengthWrap: {
    gap: 4,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: RADIUS.full,
  },
  strengthText: {
    ...TYPOGRAPHY.micro,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 44,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: COLORS.inkMuted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  termsText: {
    ...TYPOGRAPHY.caption,
    flex: 1,
  },
  termsError: {
    ...TYPOGRAPHY.micro,
    color: COLORS.danger,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  footerText: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  loginTouch: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  loginLink: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
});
