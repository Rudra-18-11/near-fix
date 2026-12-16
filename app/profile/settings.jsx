import Constants from 'expo-constants';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorState } from '../../components/ErrorState';
import { MenuItem } from '../../components/MenuItem';
import { SettingsToggle } from '../../components/SettingsToggle';
import { ListSkeleton } from '../../components/Skeleton';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { DEFAULT_USER_SETTINGS, userService } from '../../services/userService';

const SAFE_EDGES = ['bottom'];

export default function SettingsScreen() {
  const { deleteAccount } = useAuth();

  const [settings, setSettings] = useState(DEFAULT_USER_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [deleteStep, setDeleteStep] = useState(0);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const loadSettings = useCallback(async () => {
    try {
      const loaded = await userService.getSettings();
      setSettings(loaded);
      setError(null);
    } catch (err) {
      setError(err?.message || 'Unable to load settings right now.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await userService.getSettings();
        if (active) {
          setSettings(loaded);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Unable to load settings right now.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = useCallback(async (key, nextVal) => {
    const prevVal = settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
    try {
      const updated = await userService.updateSettings({ [key]: nextVal });
      setSettings(updated);
    } catch (err) {
      setSettings((prev) => ({ ...prev, [key]: prevVal }));
      Alert.alert(
        'Could not update preference',
        err?.message || 'Please try again.',
      );
    }
  }, [settings]);

  const handleFinalDelete = useCallback(async () => {
    if (isDeletingAccount) return;
    setIsDeletingAccount(true);
    try {
      await deleteAccount();
      setDeleteStep(0);
      router.replace('/onboarding');
    } catch (err) {
      setDeleteStep(0);
      Alert.alert(
        'Deletion failed',
        err?.message || 'Could not delete your account right now.',
      );
    } finally {
      setIsDeletingAccount(false);
    }
  }, [deleteAccount, isDeletingAccount]);

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <ListSkeleton count={4} />
        </View>
      ) : error ? (
        <ErrorState
          title="Couldn't load settings"
          message={error}
          onRetry={() => {
            setIsLoading(true);
            loadSettings();
          }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Notifications</Text>
            <View style={styles.card}>
              <SettingsToggle
                icon="notifications-outline"
                title="Push notifications"
                subtitle="Live updates on booking confirmation and partner arrival"
                value={settings.pushNotifications}
                onValueChange={(val) => handleToggle('pushNotifications', val)}
              />
              <SettingsToggle
                icon="alarm-outline"
                title="Booking reminders"
                subtitle="Alerts 1 hour before your scheduled service slot"
                value={settings.bookingReminders}
                onValueChange={(val) => handleToggle('bookingReminders', val)}
              />
              <SettingsToggle
                icon="pricetag-outline"
                title="Promotional offers"
                subtitle="Seasonal discounts and coupon drops"
                value={settings.promotionalOffers}
                onValueChange={(val) => handleToggle('promotionalOffers', val)}
                showDivider={false}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Preferences</Text>
            <View style={styles.card}>
              <MenuItem
                icon="language-outline"
                title="Language"
                value={settings.language}
                onPress={() =>
                  Alert.alert(
                    'Language',
                    'English is currently the supported language. More regional languages are coming soon.',
                  )
                }
              />
              <MenuItem
                icon="color-palette-outline"
                title="Appearance"
                value={settings.themeMode}
                showDivider={false}
                onPress={() =>
                  Alert.alert(
                    'Theme',
                    'NearFix uses Light theme in this release.',
                  )
                }
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Legal & App Info</Text>
            <View style={styles.card}>
              <MenuItem
                icon="information-circle-outline"
                title="About NearFix"
                value={`v${appVersion}`}
                onPress={() => router.push('/profile/about')}
              />
              <MenuItem
                icon="document-text-outline"
                title="Terms and Conditions"
                onPress={() => router.push('/profile/terms')}
              />
              <MenuItem
                icon="shield-checkmark-outline"
                title="Privacy Policy"
                showDivider={false}
                onPress={() => router.push('/profile/privacy')}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.dangerLabel}>Danger Zone</Text>
            <View style={styles.card}>
              <MenuItem
                icon="trash-outline"
                title="Delete account"
                subtitle="Permanently clear your profile, addresses, and local history"
                tone="danger"
                showDivider={false}
                onPress={() => setDeleteStep(1)}
              />
            </View>
          </View>
        </ScrollView>
      )}

      <ConfirmDialog
        visible={deleteStep === 1}
        title="Delete your NearFix account?"
        message="This will erase your profile details, saved addresses, bookings, and support tickets on this device."
        confirmLabel="Continue"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setDeleteStep(0)}
        onConfirm={() => setDeleteStep(2)}
      />

      <ConfirmDialog
        visible={deleteStep === 2}
        title="Confirm permanent deletion"
        message="This action cannot be undone. Are you completely sure you want to delete your account and start over?"
        confirmLabel="Delete permanently"
        cancelLabel="Keep account"
        destructive
        loading={isDeletingAccount}
        onCancel={() => {
          if (!isDeletingAccount) setDeleteStep(0);
        }}
        onConfirm={handleFinalDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  skeletonWrap: {
    flex: 1,
    padding: SPACING.lg,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
    textTransform: 'uppercase',
    paddingHorizontal: SPACING.xs,
  },
  dangerLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.danger,
    textTransform: 'uppercase',
    paddingHorizontal: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
});
