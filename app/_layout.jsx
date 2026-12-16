import { useFonts } from 'expo-font';
import { DefaultTheme, router, Stack, ThemeProvider, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import 'react-native-reanimated';

import { COLORS } from '../constants/theme';
import { AuthProvider } from '../context/AuthContext';
import { BookingProvider } from '../context/BookingContext';
import { LocationProvider } from '../context/LocationContext';
import { useAppBootstrap } from '../hooks/useAppBootstrap';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const NearFixTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.ink,
    border: COLORS.border,
  },
};

const STACK_SCREEN_OPTIONS = { headerBackTitle: 'Back' };
const INDEX_OPTIONS = { headerShown: false, animation: 'none' };
const ONBOARDING_OPTIONS = { headerShown: false, animation: 'fade' };
const HIDDEN_HEADER_OPTIONS = { headerShown: false };
const REVIEWS_OPTIONS = { title: 'Customer Reviews', headerShadowVisible: false };
const CATEGORY_OPTIONS = { title: 'Category Services', headerShadowVisible: false };
const PRO_OPTIONS = { title: 'Professional Profile', headerShadowVisible: false };
const BOOTSTRAP_NO_HOLD = { holdMs: 0 };

function RootNavigator() {
  const { storageChecked, hasSeenOnboarding, token } = useAppBootstrap(BOOTSTRAP_NO_HOLD);
  const segments = useSegments();
  const firstSegment = segments[0] || '';
  const lastRedirectRef = useRef(null);

  useEffect(() => {
    if (!storageChecked) return;

    const inAuthGroup = firstSegment === '(auth)';
    const onOnboarding = firstSegment === 'onboarding';
    const onRootIndex = !firstSegment;

    // Splash screen (app/index.jsx) owns initial routing after the 2s hold.
    if (onRootIndex) {
      lastRedirectRef.current = null;
      return;
    }

    let target = null;
    if (token) {
      if (inAuthGroup || onOnboarding) {
        target = '/(tabs)';
      }
    } else if (!hasSeenOnboarding) {
      if (!onOnboarding) {
        target = '/onboarding';
      }
    } else if (!inAuthGroup && !onOnboarding) {
      target = '/(auth)/login';
    }

    if (!target) {
      lastRedirectRef.current = null;
      return;
    }

    // Prevent duplicate router.replace calls while navigation is in flight
    if (lastRedirectRef.current === target) return;
    lastRedirectRef.current = target;
    router.replace(target);
  }, [firstSegment, hasSeenOnboarding, storageChecked, token]);

  return (
    <Stack screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="index" options={INDEX_OPTIONS} />
      <Stack.Screen name="onboarding" options={ONBOARDING_OPTIONS} />
      <Stack.Screen name="(auth)" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="(tabs)" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="service/[id]" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="service/reviews/[id]" options={REVIEWS_OPTIONS} />
      <Stack.Screen name="booking" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="profile" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen name="category/[id]" options={CATEGORY_OPTIONS} />
      <Stack.Screen name="pro/[id]" options={PRO_OPTIONS} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <AuthProvider>
      <LocationProvider>
        <BookingProvider>
          <ThemeProvider value={NearFixTheme}>
            <StatusBar style="dark" />
            <RootNavigator />
          </ThemeProvider>
        </BookingProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
