import { Stack } from 'expo-router';
import React from 'react';

import { COLORS } from '../../constants/theme';

const AUTH_SCREEN_OPTIONS = {
  headerShadowVisible: false,
  headerBackTitle: 'Back',
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: COLORS.ink,
};

const LOGIN_OPTIONS = { headerShown: false };
const SIGNUP_OPTIONS = { title: 'Create Account' };
const OTP_OPTIONS = { title: 'Verify OTP' };

export default function AuthLayout() {
  return (
    <Stack screenOptions={AUTH_SCREEN_OPTIONS}>
      <Stack.Screen name="login" options={LOGIN_OPTIONS} />
      <Stack.Screen name="signup" options={SIGNUP_OPTIONS} />
      <Stack.Screen name="otp" options={OTP_OPTIONS} />
    </Stack>
  );
}
