import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { ProfessionalCard } from '../../components/ProfessionalCard';
import { RazorpayCheckoutModal } from '../../components/RazorpayCheckoutModal';
import { COLORS } from '../../constants/colors';
import { RADIUS, SPACING } from '../../constants/spacing';
import { SHADOWS } from '../../constants/theme';
import { TYPOGRAPHY } from '../../constants/typography';
import { OFFERS, TIME_SLOTS } from '../../data/mockData';
import { useAuth } from '../../hooks/useAuth';
import { useBooking } from '../../hooks/useBooking';
import { bookingService } from '../../services/bookingService';
import { formatCurrency, formatDateChoices } from '../../utils/formatters';
import { isValidPincode } from '../../utils/validators';

export default function ConfirmBookingScreen() {
  const { user } = useAuth();
  const {
    cart,
    addToCart,
    decrementCartItem,
    addresses,
    selectedAddress,
    selectAddress,
    addAddress,
    nearbyPros,
    createBooking,
  } = useBooking();

  const dateChoices = useMemo(() => formatDateChoices(4), []);
  const [selectedDate, setSelectedDate] = useState(dateChoices[0].iso);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[1]);

  const primaryCategory = cart[0]?.service.categoryId;
  const candidatePros = useMemo(
    () =>
      primaryCategory
        ? nearbyPros.filter((p) => p.categoryIds.includes(primaryCategory))
        : nearbyPros,
    [nearbyPros, primaryCategory]
  );

  const initialProId = cart.find((c) => c.preferredProId)?.preferredProId || null;
  const [selectedProId, setSelectedProId] = useState(initialProId);
  const selectedPro = useMemo(
    () => candidatePros.find((p) => p.id === selectedProId) || candidatePros[0],
    [candidatePros, selectedProId]
  );

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [notes, setNotes] = useState('');

  const [isInitiatingPay, setIsInitiatingPay] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newLine1, setNewLine1] = useState('');
  const [newLine2, setNewLine2] = useState('');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [newPincode, setNewPincode] = useState('560038');

  const pricing = useMemo(
    () => bookingService.calculatePricing(cart, appliedPromo),
    [appliedPromo, cart]
  );

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const matched = OFFERS.find((o) => o.code === code);
    if (matched) {
      setAppliedPromo(code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Alert.alert('Invalid Code', 'Try NEARFIX100 or FIRSTHOME.');
    }
  };

  const handleSaveAddress = async () => {
    if (!newLine1.trim() || !isValidPincode(newPincode)) {
      Alert.alert('Invalid Address', 'Enter house/flat address and a 6-digit pincode.');
      return;
    }
    await addAddress({
      label: newLabel,
      line1: newLine1.trim(),
      line2: newLine2.trim() || 'Bengaluru',
      city: newCity.trim() || 'Bengaluru',
      pincode: newPincode.trim(),
      coordinates: selectedAddress?.coordinates || null,
    });
    setNewLine1('');
    setNewLine2('');
    setShowAddAddress(false);
  };

  const handleProceedToPay = async () => {
    if (cart.length === 0) return;
    setIsInitiatingPay(true);
    try {
      const order = await bookingService.createRazorpayOrder(
        pricing.total,
        `draft_${Date.now().toString(36)}`
      );
      setPaymentOrder(order);
      setShowPaymentModal(true);
    } finally {
      setIsInitiatingPay(false);
    }
  };

  const handlePaymentSuccess = async (paymentRes) => {
    setShowPaymentModal(false);
    const verified = await bookingService.verifyRazorpayPayment(paymentRes);
    if (!verified) {
      Alert.alert('Verification Failed', 'Payment signature could not be verified.');
      return;
    }

    const booking = await createBooking({
      items: cart,
      address: selectedAddress,
      scheduledDate: selectedDate,
      scheduledSlot: selectedSlot,
      pricing,
      preferredPro: selectedPro,
      notes: notes.trim() || undefined,
      payment: {
        provider: 'razorpay',
        orderId: paymentRes.orderId,
        paymentId: paymentRes.paymentId,
        signature: paymentRes.signature,
        method: paymentRes.method,
        methodLabel: paymentRes.methodLabel,
        amountInPaise: Math.round(pricing.total * 100),
        currency: 'INR',
        status: paymentRes.method === 'cash' ? 'authorized' : 'captured',
        paidAt: new Date().toISOString(),
      },
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.replace(`/booking/${booking.id}`);
  };

  if (cart.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <EmptyState
          icon="cart-outline"
          title="Your service cart is empty"
          subtitle="Select a home service first to schedule a professional."
          actionLabel="Explore Services"
          onActionPress={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Selected Services */}
        <Card style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Selected Services</Text>
          {cart.map((item) => (
            <View key={item.service.id} style={styles.cartRow}>
              <View style={{ flex: 1 }}>
                <Text style={TYPOGRAPHY.bodySemi}>{item.service.title}</Text>
                <Text style={styles.itemMeta}>
                  {formatCurrency(item.service.price)} • {item.service.durationMinutes} mins
                </Text>
              </View>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => decrementCartItem(item.service.id)}
                  style={styles.stepBtn}>
                  <Ionicons name="remove" size={14} color={COLORS.primary} />
                </Pressable>
                <Text style={styles.stepVal}>{item.quantity}</Text>
                <Pressable
                  onPress={() => addToCart(item.service)}
                  style={styles.stepBtn}>
                  <Ionicons name="add" size={14} color={COLORS.primary} />
                </Pressable>
              </View>
              <Text style={styles.lineTotal}>
                {formatCurrency(item.service.price * item.quantity)}
              </Text>
            </View>
          ))}
        </Card>

        {/* Select Professional */}
        <Card style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Select Professional</Text>
          <View style={styles.proList}>
            {candidatePros.slice(0, 3).map((pro) => (
              <ProfessionalCard
                key={pro.id}
                pro={pro}
                selected={selectedPro?.id === pro.id}
                onPress={() => setSelectedProId(pro.id)}
              />
            ))}
          </View>
        </Card>

        {/* Choose Date & Time */}
        <Card style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Date & Time Slot</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateRow}>
            {dateChoices.map((d) => {
              const active = d.iso === selectedDate;
              return (
                <Pressable
                  key={d.iso}
                  onPress={() => setSelectedDate(d.iso)}
                  style={[styles.datePill, active && styles.datePillActive]}>
                  <Text style={[styles.dateDay, active && { color: COLORS.white }]}>
                    {d.label}
                  </Text>
                  <Text
                    style={[
                      styles.dateNum,
                      active && { color: COLORS.primaryMuted },
                    ]}>
                    {d.dateText}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.slotGrid}>
            {TIME_SLOTS.map((slot) => {
              const active = slot === selectedSlot;
              return (
                <Pressable
                  key={slot}
                  onPress={() => setSelectedSlot(slot)}
                  style={[styles.slotPill, active && styles.slotPillActive]}>
                  <Text style={[styles.slotText, active && styles.slotTextActive]}>
                    {slot}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Service Address */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={TYPOGRAPHY.h3}>Service Address</Text>
            <Pressable onPress={() => setShowAddAddress(true)}>
              <Text style={styles.addAddrLink}>+ Add New</Text>
            </Pressable>
          </View>

          {addresses.map((addr) => {
            const active = addr.id === selectedAddress.id;
            return (
              <Pressable
                key={addr.id}
                onPress={() => selectAddress(addr.id)}
                style={[styles.addrOption, active && styles.addrActive]}>
                <Ionicons
                  name={addr.label === 'Office' ? 'briefcase-outline' : 'home-outline'}
                  size={18}
                  color={active ? COLORS.primary : COLORS.inkSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={TYPOGRAPHY.bodySemi}>{addr.label}</Text>
                  <Text style={TYPOGRAPHY.caption} numberOfLines={2}>
                    {addr.line1}, {addr.line2} - {addr.pincode}
                  </Text>
                </View>
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? COLORS.primary : COLORS.inkMuted}
                />
              </Pressable>
            );
          })}
        </Card>

        {/* Offers & Notes */}
        <Card style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Promo & Instructions</Text>
          <View style={styles.promoRow}>
            <TextInput
              value={promoInput}
              onChangeText={setPromoInput}
              placeholder="Offer code (NEARFIX100)"
              autoCapitalize="characters"
              style={styles.promoInput}
            />
            <Pressable onPress={handleApplyPromo} style={styles.applyBtn}>
              <Text style={styles.applyText}>Apply</Text>
            </Pressable>
          </View>
          {appliedPromo ? (
            <View style={styles.promoApplied}>
              <Ionicons name="pricetag" size={14} color={COLORS.success} />
              <Text style={styles.promoAppliedText}>
                {appliedPromo} applied — saving {formatCurrency(pricing.discount)}
              </Text>
              <Pressable onPress={() => setAppliedPromo('')}>
                <Text style={styles.removePromo}>Remove</Text>
              </Pressable>
            </View>
          ) : null}

          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Gate code, parking or tool notes..."
            placeholderTextColor={COLORS.inkMuted}
            style={styles.notesInput}
            multiline
          />
        </Card>

        {/* Price Summary */}
        <Card style={styles.card}>
          <Text style={TYPOGRAPHY.h3}>Bill Summary</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Item Total</Text>
            <Text style={TYPOGRAPHY.bodySemi}>{formatCurrency(pricing.subtotal)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Convenience Fee</Text>
            <Text style={TYPOGRAPHY.bodySemi}>
              {formatCurrency(pricing.convenienceFee)}
            </Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Taxes & GST (18%)</Text>
            <Text style={TYPOGRAPHY.bodySemi}>{formatCurrency(pricing.gstAmount)}</Text>
          </View>
          {pricing.discount > 0 && (
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: COLORS.success }]}>Discount</Text>
              <Text style={[TYPOGRAPHY.bodySemi, { color: COLORS.success }]}>
                -{formatCurrency(pricing.discount)}
              </Text>
            </View>
          )}
          <View style={styles.billDivider} />
          <View style={styles.billRow}>
            <Text style={TYPOGRAPHY.h3}>Total Payable</Text>
            <Text style={[TYPOGRAPHY.h2, { color: COLORS.primary }]}>
              {formatCurrency(pricing.total)}
            </Text>
          </View>
        </Card>
      </ScrollView>

      <View style={styles.payBar}>
        <View>
          <Text style={TYPOGRAPHY.h2}>{formatCurrency(pricing.total)}</Text>
          <Text style={styles.paySub}>Choose payment option next</Text>
        </View>
        <Button
          title="Confirm & Pay"
          onPress={handleProceedToPay}
          loading={isInitiatingPay}
          icon={<Ionicons name="lock-closed" size={16} color={COLORS.white} />}
        />
      </View>

      <RazorpayCheckoutModal
        visible={showPaymentModal}
        order={paymentOrder}
        amountInRupees={pricing.total}
        customerEmail={user?.email || 'customer@nearfix.app'}
        customerPhone={user?.phone || '+91 98450 12345'}
        onClose={() => setShowPaymentModal(false)}
        onFailure={(msg) => {
          setShowPaymentModal(false);
          Alert.alert('Payment Failed', msg);
        }}
        onSuccess={handlePaymentSuccess}
      />

      <Modal visible={showAddAddress} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.cardHeader}>
              <Text style={TYPOGRAPHY.h2}>Add Service Address</Text>
              <Pressable onPress={() => setShowAddAddress(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <View style={styles.labelRow}>
              {['Home', 'Office', 'Other'].map((lbl) => (
                <Pressable
                  key={lbl}
                  onPress={() => setNewLabel(lbl)}
                  style={[styles.lblChip, newLabel === lbl && styles.lblChipActive]}>
                  <Text
                    style={[
                      styles.lblText,
                      newLabel === lbl && { color: COLORS.white },
                    ]}>
                    {lbl}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Input
              label="House / Flat / Apartment"
              value={newLine1}
              onChangeText={setNewLine1}
              placeholder="Flat 302, Palm Grove"
            />
            <Input
              label="Street / Locality"
              value={newLine2}
              onChangeText={setNewLine2}
              placeholder="Indiranagar"
            />
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              <Input
                label="City"
                value={newCity}
                onChangeText={setNewCity}
                style={{ flex: 1 }}
              />
              <Input
                label="Pincode"
                value={newPincode}
                onChangeText={setNewPincode}
                keyboardType="number-pad"
                style={{ flex: 1 }}
              />
            </View>
            <Button title="Save & Select Address" onPress={handleSaveAddress} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 110,
    gap: SPACING.md,
  },
  card: {
    gap: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  itemMeta: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryLight,
  },
  stepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  stepVal: {
    fontWeight: '700',
    fontSize: 13,
    color: COLORS.primary,
    minWidth: 16,
    textAlign: 'center',
  },
  lineTotal: {
    ...TYPOGRAPHY.bodySemi,
    minWidth: 52,
    textAlign: 'right',
  },
  proList: {
    gap: SPACING.sm,
  },
  dateRow: {
    gap: SPACING.sm,
  },
  datePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    minWidth: 84,
  },
  datePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateDay: {
    fontWeight: '700',
    fontSize: 13,
    color: COLORS.ink,
  },
  dateNum: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  slotPill: {
    width: '48%',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  slotPillActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  slotTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  addAddrLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addrOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addrActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  promoRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.ink,
  },
  applyBtn: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: RADIUS.md,
  },
  applyText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  promoApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  promoAppliedText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.success,
  },
  removePromo: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.ink,
    minHeight: 54,
    textAlignVertical: 'top',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  billLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
  billDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  payBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.lg,
  },
  paySub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.success,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  labelRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  lblChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderLight,
  },
  lblChipActive: {
    backgroundColor: COLORS.primary,
  },
  lblText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
});
