import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { COLORS } from '../constants/colors';
import { RADIUS, SPACING } from '../constants/spacing';
import { TYPOGRAPHY } from '../constants/typography';
import { formatCurrency } from '../utils/formatters';

const PAYMENT_OPTIONS = [
  {
    id: 'upi',
    title: 'UPI (GPay, PhonePe, Paytm)',
    subtitle: 'Instant payment via UPI ID or app',
    icon: 'qr-code-outline',
  },
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay',
    icon: 'card-outline',
  },
  {
    id: 'wallet',
    title: 'Wallets',
    subtitle: 'Amazon Pay, PhonePe Wallet, Mobikwik',
    icon: 'wallet-outline',
  },
  {
    id: 'cash',
    title: 'Pay After Service',
    subtitle: 'Pay via UPI or cash after job completion',
    icon: 'cash-outline',
  },
];

export function RazorpayCheckoutModal({
  visible,
  order,
  amountInRupees,
  customerPhone,
  customerEmail,
  onClose,
  onSuccess,
  onFailure,
}) {
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [upiId, setUpiId] = useState('aarav@okicici');
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePay = (simulateFail = false) => {
    if (!order) return;
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      if (simulateFail) {
        onFailure('Payment declined by bank (Test Simulation).');
        return;
      }

      const methodLabels = {
        upi: `UPI (${upiId.trim() || 'GPay'})`,
        card: 'Visa •••• 4242',
        wallet: 'PhonePe Wallet',
        cash: 'Pay After Service',
      };

      onSuccess({
        paymentId: `pay_NF_${Date.now().toString(36).toUpperCase()}`,
        orderId: order.orderId,
        signature: `sig_test_${Math.random().toString(36).slice(2, 12)}`,
        method: selectedMethod,
        methodLabel: methodLabels[selectedMethod],
      });
    }, 900);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.logoBox}>
                <Text style={styles.logoText}>NF</Text>
              </View>
              <View>
                <Text style={styles.merchantName}>NearFix Payment</Text>
                <Text style={styles.orderId}>Order {order?.orderId || 'Initializing'}</Text>
              </View>
            </View>
            <Pressable onPress={onClose} disabled={isProcessing} hitSlop={10}>
              <Ionicons name="close" size={22} color={COLORS.white} />
            </Pressable>
          </View>

          <View style={styles.amountBanner}>
            <View>
              <Text style={styles.amountLabel}>Payable Amount</Text>
              <Text style={styles.amountValue}>{formatCurrency(amountInRupees)}</Text>
            </View>
            <View style={styles.sandboxPill}>
              <Ionicons name="shield-checkmark" size={12} color={COLORS.success} />
              <Text style={styles.sandboxText}>Secured Checkout</Text>
            </View>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ gap: SPACING.md }}>
            <Text style={styles.contactLine}>
              Receipt to {customerPhone} • {customerEmail}
            </Text>

            <Text style={styles.sectionTitle}>Payment Options</Text>

            {PAYMENT_OPTIONS.map((opt) => {
              const active = selectedMethod === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setSelectedMethod(opt.id)}
                  style={[styles.optionCard, active && styles.optionActive]}>
                  <View style={styles.optionLeft}>
                    <Ionicons
                      name={opt.icon}
                      size={22}
                      color={active ? COLORS.primary : COLORS.inkSecondary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionTitle}>{opt.title}</Text>
                      <Text style={styles.optionSub}>{opt.subtitle}</Text>
                    </View>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
              );
            })}

            {selectedMethod === 'upi' && (
              <View style={styles.upiBox}>
                <Text style={styles.inputLabel}>UPI ID / VPA</Text>
                <TextInput
                  value={upiId}
                  onChangeText={setUpiId}
                  placeholder="yourname@okaxis"
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => handlePay(false)}
              disabled={isProcessing}
              style={styles.payBtn}>
              {isProcessing ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.payBtnText}>
                  {selectedMethod === 'cash'
                    ? 'Confirm Booking (Pay Later)'
                    : `Pay ${formatCurrency(amountInRupees)} Now`}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => handlePay(true)}
              disabled={isProcessing}
              style={styles.failLink}>
              <Text style={styles.failLinkText}>Simulate Payment Failure</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  header: {
    backgroundColor: COLORS.darkCard,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoBox: {
    width: SPACING.xxxl + SPACING.xs,
    height: SPACING.xxxl + SPACING.xs,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.white,
  },
  merchantName: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.white,
  },
  orderId: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  amountBanner: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.border,
  },
  amountValue: {
    ...TYPOGRAPHY.h2,
    color: COLORS.white,
  },
  sandboxPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  sandboxText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.success,
  },
  body: {
    padding: SPACING.lg,
  },
  contactLine: {
    ...TYPOGRAPHY.caption,
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  sectionTitle: {
    ...TYPOGRAPHY.bodySemi,
    marginTop: SPACING.xs,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  optionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  optionTitle: {
    ...TYPOGRAPHY.bodySemi,
  },
  optionSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.inkMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  upiBox: {
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...TYPOGRAPHY.body,
    color: COLORS.ink,
  },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  payBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  payBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.white,
  },
  failLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  failLinkText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
  },
});
