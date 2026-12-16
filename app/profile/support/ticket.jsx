import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../../constants/theme';
import { bookingService } from '../../../services/bookingService';
import { supportService } from '../../../services/supportService';

const SAFE_EDGES = ['bottom'];

export default function RaiseTicketScreen() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState('');

  useEffect(() => {
    let active = true;
    bookingService
      .getBookings({ page: 1, pageSize: 6 })
      .then((res) => {
        if (active) {
          setRecentBookings(res?.items || []);
        }
      })
      .catch(() => {
        // Optional picker can fail silently
      });
    return () => {
      active = false;
    };
  }, []);

  const validate = () => {
    const next = {};
    if (subject.trim().length < 4) {
      next.subject = 'Enter a short summary (at least 4 characters)';
    }
    if (message.trim().length < 10) {
      next.message = 'Describe your issue (at least 10 characters)';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setApiError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await supportService.submitTicket({
        subject: subject.trim(),
        message: message.trim(),
        bookingId: selectedBookingId,
      });
      setCreatedTicketId(res.ticketId);
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setApiError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to submit your ticket right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdTicketId) {
    return (
      <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>Support ticket raised</Text>
          <Text style={styles.successSub}>
            Ticket #{createdTicketId} has been logged. Our support team usually
            responds within 2 hours.
          </Text>
          <Button
            label="Back to Support"
            onPress={() => router.back()}
            style={styles.successBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {apiError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
              <Text style={styles.errorText}>{apiError}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Input
              label="Subject"
              value={subject}
              onChangeText={(text) => {
                setSubject(text);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
              }}
              placeholder="e.g. Refund status or reschedule help"
              error={errors.subject}
            />

            {recentBookings.length > 0 ? (
              <View style={styles.pickerSection}>
                <Text style={styles.pickerLabel}>
                  Related booking (optional)
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bookingChips}>
                  <Pressable
                    onPress={() => setSelectedBookingId(null)}
                    accessibilityRole="button"
                    accessibilityLabel="No specific booking"
                    style={[
                      styles.bookingChip,
                      !selectedBookingId && styles.bookingChipSelected,
                    ]}>
                    <Text
                      style={[
                        styles.bookingChipText,
                        !selectedBookingId && styles.bookingChipTextSelected,
                      ]}>
                      General query
                    </Text>
                  </Pressable>

                  {recentBookings.map((b) => {
                    const active = selectedBookingId === b.id;
                    return (
                      <Pressable
                        key={b.id}
                        onPress={() => setSelectedBookingId(b.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Select booking ${b.id}, ${b.serviceName}`}
                        style={[
                          styles.bookingChip,
                          active && styles.bookingChipSelected,
                        ]}>
                        <Text
                          style={[
                            styles.bookingChipText,
                            active && styles.bookingChipTextSelected,
                          ]}
                          numberOfLines={1}>
                          #{b.id} • {b.serviceName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Message</Text>
              <TextInput
                value={message}
                onChangeText={(text) => {
                  setMessage(text);
                  if (errors.message) {
                    setErrors((prev) => ({ ...prev, message: '' }));
                  }
                }}
                placeholder="Tell us what happened so we can help quickly..."
                placeholderTextColor={COLORS.inkMuted}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                style={[
                  styles.textarea,
                  errors.message && styles.textareaError,
                ]}
              />
              {errors.message ? (
                <Text style={styles.fieldError}>{errors.message}</Text>
              ) : null}
            </View>

            <Button
              label="Submit ticket"
              loading={isSubmitting}
              disabled={isSubmitting}
              onPress={handleSubmit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  pickerSection: {
    gap: SPACING.xs,
  },
  pickerLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  bookingChips: {
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  bookingChip: {
    minHeight: 44,
    maxWidth: 220,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
  },
  bookingChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  bookingChipText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  bookingChipTextSelected: {
    color: COLORS.primary,
  },
  fieldGroup: {
    gap: SPACING.xs,
  },
  fieldLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  textarea: {
    minHeight: 120,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    ...TYPOGRAPHY.body,
    color: COLORS.ink,
  },
  textareaError: {
    borderColor: COLORS.danger,
  },
  fieldError: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  successIcon: {
    width: SPACING.xxxl * 2.5,
    height: SPACING.xxxl * 2.5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
    textAlign: 'center',
  },
  successSub: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
    textAlign: 'center',
  },
  successBtn: {
    alignSelf: 'stretch',
    marginTop: SPACING.sm,
  },
});
