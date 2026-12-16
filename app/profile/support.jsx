import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Accordion } from '../../components/Accordion';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { SectionHeader } from '../../components/SectionHeader';
import { ListSkeleton } from '../../components/Skeleton';
import { TicketCard } from '../../components/TicketCard';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { SUPPORT_CONTACT, supportService } from '../../services/supportService';

const SAFE_EDGES = ['bottom'];

export default function SupportScreen() {
  const [faqs, setFaqs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadSupportData = useCallback(async ({ silent = false } = {}) => {
    try {
      const [loadedFaqs, loadedTickets] = await Promise.all([
        supportService.getFaqs(),
        supportService.getTickets(),
      ]);
      setFaqs(loadedFaqs);
      setTickets(loadedTickets);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(err?.message || 'Unable to load help & support right now.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedFaqs, loadedTickets] = await Promise.all([
          supportService.getFaqs(),
          supportService.getTickets(),
        ]);
        if (active) {
          setFaqs(loadedFaqs);
          setTickets(loadedTickets);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Unable to load help & support right now.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const [loadedFaqs, loadedTickets] = await Promise.all([
            supportService.getFaqs(),
            supportService.getTickets(),
          ]);
          if (active) {
            setFaqs(loadedFaqs);
            setTickets(loadedTickets);
            setError(null);
          }
        } catch {
          // Silent refresh on focus
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const handleOpenLink = useCallback(async (url, fallbackLabel) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Contact NearFix', fallbackLabel);
      }
    } catch {
      Alert.alert('Contact NearFix', fallbackLabel);
    }
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <ListSkeleton count={4} />
        </View>
      ) : error ? (
        <ErrorState
          title="Couldn't load support"
          message={error}
          onRetry={() => {
            setIsLoading(true);
            loadSupportData();
          }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                loadSupportData();
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }>
          <View style={styles.contactCard}>
            <Text style={styles.contactTitle}>Need quick help?</Text>
            <Text style={styles.contactSub}>
              Reach our customer care team 7 days a week from 8 AM to 10 PM.
            </Text>

            <View style={styles.contactActions}>
              <Pressable
                onPress={() =>
                  handleOpenLink(
                    SUPPORT_CONTACT.phoneHref,
                    `Call us at ${SUPPORT_CONTACT.phoneDisplay}`,
                  )
                }
                accessibilityRole="button"
                accessibilityLabel="Call NearFix support"
                style={({ pressed }) => [
                  styles.contactBtn,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="call-outline" size={18} color={COLORS.primary} />
                <Text style={styles.contactBtnText}>Call us</Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  handleOpenLink(
                    SUPPORT_CONTACT.emailHref,
                    `Email us at ${SUPPORT_CONTACT.email}`,
                  )
                }
                accessibilityRole="button"
                accessibilityLabel="Email NearFix support"
                style={({ pressed }) => [
                  styles.contactBtn,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="mail-outline" size={18} color={COLORS.primary} />
                <Text style={styles.contactBtnText}>Email support</Text>
              </Pressable>
            </View>

            <Button
              label="Raise a ticket"
              onPress={() => router.push('/profile/support/ticket')}
            />
          </View>

          <View style={styles.section}>
            <SectionHeader title="Frequently asked questions" />
            <View style={styles.listGap}>
              {faqs.map((faq) => (
                <Accordion
                  key={faq.id}
                  title={faq.question}
                  content={faq.answer}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="My tickets"
              actionLabel="New ticket"
              onAction={() => router.push('/profile/support/ticket')}
            />
            {tickets.length === 0 ? (
              <EmptyState
                icon="chatbubble-ellipses-outline"
                title="No support tickets yet"
                subtitle="Need assistance with a booking or payment? Raise a ticket and we'll follow up."
                actionLabel="Raise a ticket"
                onAction={() => router.push('/profile/support/ticket')}
              />
            ) : (
              <View style={styles.listGap}>
                {tickets.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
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
  contactCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  contactTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  contactSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  contactActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  contactBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  contactBtnText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
  section: {
    gap: SPACING.md,
  },
  listGap: {
    gap: SPACING.sm,
  },
  pressed: {
    opacity: 0.85,
  },
});
