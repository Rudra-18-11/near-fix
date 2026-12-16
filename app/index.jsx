import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Loader } from '../components/Loader';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { useAppBootstrap } from '../hooks/useAppBootstrap';

export default function SplashScreenView() {
  const { isReady, hasSeenOnboarding, token } = useAppBootstrap();
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.88));
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    if (!isReady || hasRedirectedRef.current) return;
    hasRedirectedRef.current = true;

    const targetHref = !hasSeenOnboarding
      ? '/onboarding'
      : !token
        ? '/(auth)/login'
        : '/(tabs)';

    router.replace(targetHref);
  }, [hasSeenOnboarding, isReady, token]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}>
          <View style={styles.logoBox}>
            <Ionicons name="construct" size={40} color={COLORS.white} />
          </View>
          <Text style={styles.wordmark}>NearFix</Text>
          <Text style={styles.tagline}>Trusted home services at your doorstep</Text>
        </Animated.View>

        <View style={styles.loaderWrap}>
          <Loader label="Checking session..." fullScreen={false} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
  },
  brandBlock: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    ...SHADOWS.md,
  },
  wordmark: {
    ...TYPOGRAPHY.hero,
    color: COLORS.ink,
  },
  tagline: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
  },
  loaderWrap: {
    marginTop: SPACING.xl,
  },
});
