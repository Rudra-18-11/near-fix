import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Loader } from '../../components/Loader';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { getBookingById } from '../../services/bookingService';
import { formatCurrency } from '../../utils/formatters';

export default function BookingSuccessScreen() {
  const params = useLocalSearchParams();
  const bookingId = Array.isArray(params.bookingId)
    ? params.bookingId[0]
    : params.bookingId;
  const transactionId = Array.isArray(params.transactionId)
    ? params.transactionId[0]
    : params.transactionId;

  const [scaleAnim] = useState(() => new Animated.Value(0));
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 60,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    // Prevent returning back into payment/summary steps via hardware back button
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    if (!bookingId) {
      return () => {
        active = false;
      };
    }

    (async () => {
      try {
        const fetched = await getBookingById(bookingId);
        if (active) setBooking(fetched);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.checkCircle,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}>
          <Ionicons name="checkmark" size={48} color={COLORS.white} />
        </Animated.View>

        <Text style={styles.title}>Booking Confirmed!</Text>
        <Text style={styles.subtitle}>
          Your home service request is confirmed and queued for dispatch.
        </Text>

        {isLoading ? (
          <Loader label="Loading receipt..." />
        ) : booking ? (
          <View style={styles.summaryCard}>
            <View style={styles.row}>
              <Text style={styles.key}>Booking ID</Text>
              <Text style={styles.val}>#{booking.id}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.key}>Service</Text>
              <Text style={styles.val} numberOfLines={2}>
                {booking.serviceName}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.key}>Scheduled Slot</Text>
              <Text style={styles.val}>
                {booking.dateLabel || booking.date} • {booking.timeSlot}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.key}>Professional</Text>
              <Text style={styles.val}>
                {booking.professional?.name || 'Auto-assigned partner'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.key}>Payment</Text>
              <Text style={styles.val}>
                {booking.paymentStatus === 'PAID'
                  ? `Paid (${transactionId || booking.transactionId || 'Online'})`
                  : 'Pay After Service'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={TYPOGRAPHY.h3}>Total</Text>
              <Text style={styles.totalVal}>
                {formatCurrency(booking.pricing?.total)}
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {bookingId ? (
          <Button
            title="Track Booking"
            onPress={() => router.replace(`/booking/${bookingId}`)}
          />
        ) : null}
        <Button
          title="Back to Home"
          variant="outline"
          onPress={() => router.replace('/(tabs)')}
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
  content: {
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.md,
    paddingTop: SPACING.xxxl,
  },
  checkCircle: {
    width: 92,
    height: 92,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    ...SHADOWS.lg,
  },
  title: {
    ...TYPOGRAPHY.h1,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: SPACING.sm,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  key: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  val: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
    flex: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.xs,
  },
  totalVal: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  footer: {
    padding: SPACING.lg,
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
});
