import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { COLORS, RADIUS, SPACING } from '../constants/theme';

export function SkeletonBox({ width = '100%', height = 16, radius = RADIUS.md, style }) {
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius: radius, opacity },
        style,
      ]}
    />
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.wrap}>
      <SkeletonBox height={132} radius={RADIUS.xl} />
      <View style={styles.catGrid}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <View key={idx} style={styles.catSlot}>
            <SkeletonBox height={76} radius={RADIUS.lg} />
          </View>
        ))}
      </View>
      <SkeletonBox width="45%" height={20} />
      <View style={styles.rowCards}>
        <SkeletonBox width={210} height={156} radius={RADIUS.lg} />
        <SkeletonBox width={210} height={156} radius={RADIUS.lg} />
      </View>
      <SkeletonBox width="52%" height={20} />
      <SkeletonBox height={110} radius={RADIUS.lg} />
      <SkeletonBox height={110} radius={RADIUS.lg} />
    </View>
  );
}

export function ListSkeleton({ count = 4 }) {
  return (
    <View style={styles.wrap}>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonBox key={idx} height={116} radius={RADIUS.lg} />
      ))}
    </View>
  );
}

export function DetailSkeleton() {
  return (
    <View style={styles.wrap}>
      <SkeletonBox height={170} radius={RADIUS.xl} />
      <SkeletonBox width="40%" height={20} />
      <SkeletonBox height={110} radius={RADIUS.lg} />
      <SkeletonBox width="50%" height={20} />
      <SkeletonBox height={64} radius={RADIUS.md} />
      <SkeletonBox height={64} radius={RADIUS.md} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: COLORS.border,
  },
  wrap: {
    gap: SPACING.md,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SPACING.xs,
  },
  catSlot: {
    width: '25%',
    padding: SPACING.xs,
  },
  rowCards: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
});
