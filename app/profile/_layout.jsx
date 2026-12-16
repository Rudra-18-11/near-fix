import { Stack } from 'expo-router';
import React from 'react';

import { COLORS } from '../../constants/theme';

const STACK_SCREEN_OPTIONS = {
  headerShadowVisible: false,
  headerBackTitle: 'Back',
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.ink,
};

const EDIT_OPTIONS = { title: 'Personal Details' };
const CHANGE_PASSWORD_OPTIONS = { title: 'Change Password' };
const ADDRESSES_OPTIONS = { title: 'Saved Addresses' };
const SUPPORT_OPTIONS = { title: 'Help & Support' };
const TICKET_OPTIONS = { title: 'Raise a Support Ticket' };
const SETTINGS_OPTIONS = { title: 'Settings' };
const ABOUT_OPTIONS = { title: 'About NearFix' };
const TERMS_OPTIONS = { title: 'Terms & Conditions' };
const PRIVACY_OPTIONS = { title: 'Privacy Policy' };

export default function ProfileLayout() {
  return (
    <Stack screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="edit" options={EDIT_OPTIONS} />
      <Stack.Screen name="change-password" options={CHANGE_PASSWORD_OPTIONS} />
      <Stack.Screen name="addresses" options={ADDRESSES_OPTIONS} />
      <Stack.Screen name="support" options={SUPPORT_OPTIONS} />
      <Stack.Screen name="support/ticket" options={TICKET_OPTIONS} />
      <Stack.Screen name="settings" options={SETTINGS_OPTIONS} />
      <Stack.Screen name="about" options={ABOUT_OPTIONS} />
      <Stack.Screen name="terms" options={TERMS_OPTIONS} />
      <Stack.Screen name="privacy" options={PRIVACY_OPTIONS} />
    </Stack>
  );
}
