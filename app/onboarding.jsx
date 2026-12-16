import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { Loader } from '../components/Loader';
import { OnboardingSlide } from '../components/OnboardingSlide';
import { PaginationDots } from '../components/PaginationDots';
import { COLORS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { getOnboardingSlides } from '../services/onboardingService';

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const { width } = useWindowDimensions();
  const listRef = useRef(null);
  const [scrollX] = useState(() => new Animated.Value(0));

  const [slides, setSlides] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const loadSlides = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOnboardingSlides();
      setSlides(data);
    } catch (err) {
      setError(err?.message || 'Could not load onboarding slides.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getOnboardingSlides();
        if (active) setSlides(data);
      } catch (err) {
        if (active) setError(err?.message || 'Could not load onboarding slides.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFinish = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace('/(auth)/login');
    } catch (err) {
      setError(err?.message || 'Unable to save onboarding preference.');
      setSubmitting(false);
    }
  }, [completeOnboarding, submitting]);

  const handleNext = useCallback(() => {
    if (activeIndex < slides.length - 1) {
      const nextIdx = activeIndex + 1;
      listRef.current?.scrollToIndex({ index: nextIdx, animated: true });
      setActiveIndex(nextIdx);
    } else {
      handleFinish();
    }
  }, [activeIndex, handleFinish, slides.length]);

  const handleSelectIndex = useCallback((idx) => {
    listRef.current?.scrollToIndex({ index: idx, animated: true });
    setActiveIndex(idx);
  }, []);

  const renderSlide = useCallback(
    ({ item }) => <OnboardingSlide item={item} width={width} />,
    [width]
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loader label="Preparing NearFix..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safe}>
        <ErrorState title="Onboarding unavailable" message={error} onRetry={loadSlides} />
      </SafeAreaView>
    );
  }

  if (slides.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          icon="sparkles-outline"
          title="Welcome to NearFix"
          subtitle="Let us take you straight to sign in."
          actionLabel="Continue to Login"
          onActionPress={handleFinish}
        />
      </SafeAreaView>
    );
  }

  const isLastSlide = activeIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>NearFix</Text>
        <Pressable
          onPress={handleFinish}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          style={styles.skipBtn}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <Animated.FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1));
          setActiveIndex(idx);
        }}
        renderItem={renderSlide}
      />

      <View style={styles.footer}>
        <PaginationDots
          count={slides.length}
          scrollX={scrollX}
          pageWidth={width}
          onSelectIndex={handleSelectIndex}
        />

        <Button
          title={isLastSlide ? 'Get Started' : 'Next'}
          onPress={handleNext}
          loading={submitting}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
  },
  brand: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  skipBtn: {
    minWidth: 48,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  skip: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.inkSecondary,
  },
  footer: {
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
});
