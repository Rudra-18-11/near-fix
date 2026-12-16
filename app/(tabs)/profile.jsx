import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorState } from '../../components/ErrorState';
import { MenuItem } from '../../components/MenuItem';
import { ProfileHeader } from '../../components/ProfileHeader';
import { ListSkeleton } from '../../components/Skeleton';
import { StatCard } from '../../components/StatCard';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useBooking } from '../../hooks/useBooking';
import { userService } from '../../services/userService';

const SAFE_EDGES = ['top'];

export default function ProfileScreen() {
  const { user, logout, updateUserProfile } = useAuth();
  const { bookings, addresses, refreshBookings, refreshAddresses } = useBooking();

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadProfileData = useCallback(
    async ({ showSpinner = false } = {}) => {
      if (showSpinner) setIsLoading(true);
      try {
        const [profile] = await Promise.all([
          userService.getProfile(),
          refreshBookings(),
          refreshAddresses(),
        ]);
        if (profile && updateUserProfile) {
          await updateUserProfile(profile);
        }
        setError(null);
      } catch (err) {
        setError(err?.message || 'Unable to load your profile right now.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [refreshAddresses, refreshBookings, updateUserProfile],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          await Promise.all([refreshBookings(), refreshAddresses()]);
          if (active) setError(null);
        } catch (err) {
          if (active) {
            setError(err?.message || 'Unable to sync profile stats.');
          }
        }
      })();
      return () => {
        active = false;
      };
    }, [refreshAddresses, refreshBookings]),
  );

  const stats = useMemo(() => {
    const totalBookings = bookings.length;
    const completedBookings = bookings.filter(
      (b) => b.status === 'COMPLETED' || b.status === 'completed',
    ).length;
    const savedAddresses = addresses.length;
    return { totalBookings, completedBookings, savedAddresses };
  }, [addresses.length, bookings]);

  const handleConfirmLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      setLogoutVisible(false);
      router.replace('/(auth)/login');
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout]);

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              loadProfileData();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }>
        <Text style={styles.pageTitle}>Profile</Text>

        {isLoading ? (
          <ListSkeleton count={3} />
        ) : error && !user ? (
          <ErrorState
            title="Could not load profile"
            message={error}
            onRetry={() => loadProfileData({ showSpinner: true })}
          />
        ) : (
          <>
            <ProfileHeader
              user={user}
              onEditPress={() => router.push('/profile/edit')}
            />

            <View style={styles.statsRow}>
              <StatCard
                icon="calendar-outline"
                label="Bookings"
                value={String(stats.totalBookings)}
                tintColor={COLORS.primary}
                tintBg={COLORS.primaryLight}
              />
              <StatCard
                icon="checkmark-done-outline"
                label="Completed"
                value={String(stats.completedBookings)}
                tintColor={COLORS.success}
                tintBg={COLORS.successLight}
              />
              <StatCard
                icon="location-outline"
                label="Addresses"
                value={String(stats.savedAddresses)}
                tintColor={COLORS.accentDark}
                tintBg={COLORS.accentLight}
              />
            </View>

            <View style={styles.menuCard}>
              <MenuItem
                icon="person-outline"
                title="Personal details"
                subtitle="Name, phone number, email & avatar"
                onPress={() => router.push('/profile/edit')}
              />
              <MenuItem
                icon="location-outline"
                title="Saved addresses"
                subtitle="Manage home, work & service addresses"
                value={String(stats.savedAddresses)}
                onPress={() => router.push('/profile/addresses')}
              />
              <MenuItem
                icon="receipt-outline"
                title="Booking history"
                subtitle="View past, upcoming & cancelled services"
                value={String(stats.totalBookings)}
                onPress={() => router.push('/(tabs)/bookings')}
              />
              <MenuItem
                icon="help-buoy-outline"
                title="Support"
                subtitle="FAQs, contact options & support tickets"
                onPress={() => router.push('/profile/support')}
              />
              <MenuItem
                icon="settings-outline"
                title="Settings"
                subtitle="Notifications, privacy, terms & account"
                showDivider={false}
                onPress={() => router.push('/profile/settings')}
              />
            </View>

            <View style={styles.menuCard}>
              <MenuItem
                icon="log-out-outline"
                title="Logout"
                subtitle="Sign out of your NearFix account"
                tone="danger"
                showDivider={false}
                onPress={() => setLogoutVisible(true)}
              />
            </View>
          </>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={logoutVisible}
        title="Log out of NearFix?"
        message="You will need to sign in again to book services or track active bookings."
        confirmLabel="Logout"
        cancelLabel="Stay signed in"
        destructive
        loading={isLoggingOut}
        onCancel={() => {
          if (!isLoggingOut) setLogoutVisible(false);
        }}
        onConfirm={handleConfirmLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  pageTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.ink,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
});
