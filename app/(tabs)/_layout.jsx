import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React, { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';

const TAB_LABEL_STYLE = { ...TYPOGRAPHY.micro };
const BADGE_STYLE = { backgroundColor: COLORS.primary };

function renderHomeIcon({ color, focused }) {
  return (
    <Ionicons
      name={focused ? 'home' : 'home-outline'}
      size={22}
      color={typeof color === 'string' ? color : COLORS.primary}
    />
  );
}

function renderExploreIcon({ color, focused }) {
  return (
    <Ionicons
      name={focused ? 'compass' : 'compass-outline'}
      size={22}
      color={typeof color === 'string' ? color : COLORS.primary}
    />
  );
}

function renderBookingsIcon({ color, focused }) {
  return (
    <Ionicons
      name={focused ? 'receipt' : 'receipt-outline'}
      size={22}
      color={typeof color === 'string' ? color : COLORS.primary}
    />
  );
}

function renderProfileIcon({ color, focused }) {
  return (
    <Ionicons
      name={focused ? 'person' : 'person-outline'}
      size={22}
      color={typeof color === 'string' ? color : COLORS.primary}
    />
  );
}

const HOME_OPTIONS = { title: 'Home', tabBarIcon: renderHomeIcon };
const EXPLORE_OPTIONS = { title: 'Explore', tabBarIcon: renderExploreIcon };
const PROFILE_OPTIONS = { title: 'Profile', tabBarIcon: renderProfileIcon };

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { bookings } = useBooking();
  const activeCount = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status !== 'COMPLETED' &&
          b.status !== 'CANCELLED' &&
          b.status !== 'completed' &&
          b.status !== 'cancelled',
      ).length,
    [bookings],
  );

  const bottomPadding = Math.max(insets.bottom, 8);

  const screenOptions = useMemo(
    () => ({
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.inkMuted,
      tabBarStyle: {
        backgroundColor: COLORS.surface,
        borderTopColor: COLORS.borderLight,
        height: 56 + bottomPadding,
        paddingBottom: bottomPadding,
        paddingTop: 6,
      },
      tabBarLabelStyle: TAB_LABEL_STYLE,
      headerShown: false,
    }),
    [bottomPadding],
  );

  const bookingsOptions = useMemo(
    () => ({
      title: 'Bookings',
      tabBarBadge: activeCount > 0 ? activeCount : undefined,
      tabBarBadgeStyle: BADGE_STYLE,
      tabBarIcon: renderBookingsIcon,
    }),
    [activeCount],
  );

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen name="index" options={HOME_OPTIONS} />
      <Tabs.Screen name="explore" options={EXPLORE_OPTIONS} />
      <Tabs.Screen name="bookings" options={bookingsOptions} />
      <Tabs.Screen name="profile" options={PROFILE_OPTIONS} />
    </Tabs>
  );
}
