import { Stack } from 'expo-router';
import React from 'react';

import { COLORS } from '../../constants/theme';

const STACK_SCREEN_OPTIONS = {
  headerShadowVisible: false,
  headerBackTitle: 'Back',
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.ink,
};

const HIDDEN_HEADER_OPTIONS = { headerShown: false };
const SUCCESS_SCREEN_OPTIONS = { headerShown: false, gestureEnabled: false };
const TRACK_OPTIONS = { title: 'Track Booking' };
const CONFIRM_OPTIONS = { title: 'Confirm Booking' };

export default function BookingLayout() {
  return (
    <Stack screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="index" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="professional" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="schedule" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="address" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="summary" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="payment" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="success" options={SUCCESS_SCREEN_OPTIONS} />
      <Stack.Screen name="[id]" options={TRACK_OPTIONS} />
      <Stack.Screen name="confirm" options={CONFIRM_OPTIONS} />
    </Stack>
  );
}
