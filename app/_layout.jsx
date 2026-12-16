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

function RootNavigator() {
  const { storageChecked, hasSeenOnboarding, token } = useAppBootstrap();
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
    if (!hasSeenOnboarding && !onOnboarding) {
      target = '/onboarding';
    } else if (hasSeenOnboarding && !token && !inAuthGroup && !onOnboarding) {
      target = '/(auth)/login';
    } else if (token && (inAuthGroup || onOnboarding)) {
      target = '/(tabs)';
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
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="service/[id]"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="service/reviews/[id]"
        options={{ title: 'Customer Reviews', headerShadowVisible: false }}
      />
      <Stack.Screen
        name="booking"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="category/[id]"
        options={{ title: 'Category Services', headerShadowVisible: false }}
      />
      <Stack.Screen
        name="pro/[id]"
        options={{ title: 'Professional Profile', headerShadowVisible: false }}
      />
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
