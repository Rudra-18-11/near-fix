import React from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { COLORS, RADIUS, SPACING } from '../constants/theme';

function PaginationDotsBase({ count, scrollX, pageWidth, onSelectIndex }) {
  const safeWidth = Math.max(pageWidth || 1, 1);

  return (
    <View style={styles.dots}>
      {Array.from({ length: count }).map((_, idx) => {
        const inputRange = [
          (idx - 1) * safeWidth,
          idx * safeWidth,
          (idx + 1) * safeWidth,
        ];
        const dotWidth = scrollX.interpolate({
          inputRange,
          outputRange: [8, 26, 8],
          extrapolate: 'clamp',
        });
        const dotOpacity = scrollX.interpolate({
          inputRange,
          outputRange: [0.35, 1, 0.35],
          extrapolate: 'clamp',
        });

        return (
          <Pressable
            key={`dot-${idx}`}
            onPress={() => onSelectIndex?.(idx)}
            accessibilityRole="button"
            accessibilityLabel={`Go to slide ${idx + 1}`}
            style={styles.dotTouch}>
            <Animated.View
              style={[
                styles.dot,
                {
                  width: dotWidth,
                  opacity: dotOpacity,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export const PaginationDots = React.memo(PaginationDotsBase);

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  dotTouch: {
    minHeight: 44,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
});
