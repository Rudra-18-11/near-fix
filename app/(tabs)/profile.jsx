import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { COLORS } from '../../constants/colors';
import { isBackendConfigured } from '../../constants/config';
import { RADIUS, SPACING } from '../../constants/spacing';
import { TYPOGRAPHY } from '../../constants/typography';
import { useAuth } from '../../hooks/useAuth';
import { useBooking } from '../../hooks/useBooking';
import { isValidPincode } from '../../utils/validators';

export default function ProfileScreen() {
  const { user, updateUserProfile, logout } = useAuth();
  const { addresses, selectedAddress, selectAddress, addAddress, bookings } = useBooking();

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newLine1, setNewLine1] = useState('');
  const [newLine2, setNewLine2] = useState('');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [newPincode, setNewPincode] = useState('560038');

  const handleSaveProfile = async () => {
    if (editName.trim().length < 2) {
      Alert.alert('Invalid Name', 'Please enter your full name.');
      return;
    }
    await updateUserProfile({ name: editName.trim(), phone: editPhone.trim() });
    setShowEditProfile(false);
  };

  const handleSaveAddress = async () => {
    if (!newLine1.trim() || !isValidPincode(newPincode)) {
      Alert.alert('Invalid Address', 'Enter flat/house details and a 6-digit pincode.');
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

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={TYPOGRAPHY.h1}>Profile</Text>

        {/* Personal Details */}
        <Card style={styles.userCard}>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.name || 'NF').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={TYPOGRAPHY.h3}>{user?.name || 'NearFix Customer'}</Text>
              <Text style={TYPOGRAPHY.caption}>{user?.email}</Text>
              <Text style={styles.phone}>{user?.phone || '+91 98450 12345'}</Text>
            </View>
            <Pressable
              onPress={() => {
                setEditName(user?.name || '');
                setEditPhone(user?.phone || '');
                setShowEditProfile(true);
              }}
              style={styles.editPill}>
              <Text style={styles.editPillText}>Edit</Text>
            </Pressable>
          </View>
        </Card>

        {/* Stats */}
        <Card style={styles.statsCard}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{bookings.length}</Text>
            <Text style={styles.statLbl}>Bookings</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{addresses.length}</Text>
            <Text style={styles.statLbl}>Addresses</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>₹10k</Text>
            <Text style={styles.statLbl}>Protection</Text>
          </View>
        </Card>

        {/* Saved Addresses */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={TYPOGRAPHY.h3}>Saved Addresses</Text>
            <Pressable onPress={() => setShowAddAddress(true)}>
              <Text style={styles.addLink}>+ Add New</Text>
            </Pressable>
          </View>

          {addresses.map((addr) => {
            const active = addr.id === selectedAddress?.id;
            return (
              <Pressable
                key={addr.id}
                onPress={() => selectAddress(addr.id)}
                style={[styles.addrRow, active && styles.addrActive]}>
                <Ionicons
                  name={addr.label === 'Office' ? 'briefcase-outline' : 'home-outline'}
                  size={18}
                  color={active ? COLORS.primary : COLORS.inkSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={TYPOGRAPHY.bodySemi}>{addr.label}</Text>
                  <Text style={TYPOGRAPHY.caption}>
                    {addr.line1}, {addr.line2} - {addr.pincode}
                  </Text>
                </View>
                {active && (
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                )}
              </Pressable>
            );
          })}
        </Card>

        {/* Support & Settings */}
        <Card style={styles.sectionCard}>
          <Text style={TYPOGRAPHY.h3}>Support & Settings</Text>

          <Pressable onPress={() => router.push('/(tabs)/bookings')} style={styles.menuRow}>
            <Ionicons name="receipt-outline" size={20} color={COLORS.primary} />
            <Text style={styles.menuText}>Booking History & Receipts</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
          </Pressable>

          <View style={styles.menuRow}>
            <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.success} />
            <Text style={styles.menuText}>
              JWT Auth: SecureStore ({isBackendConfigured ? 'Spring Boot Live' : 'Demo Mode'})
            </Text>
          </View>

          <Pressable
            onPress={() =>
              Alert.alert(
                'NearFix Customer Support',
                '24/7 Helpline: +91 80 4568 9000\nEmail: support@nearfix.app\nUp to 90-day service warranty on all jobs.'
              )
            }
            style={styles.menuRow}>
            <Ionicons name="help-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.menuText}>Help Center & Warranty Claims</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
          </Pressable>
        </Card>

        <Button title="Sign Out" variant="danger" onPress={handleLogout} />
      </ScrollView>

      {/* Edit Personal Details Modal */}
      <Modal visible={showEditProfile} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.sectionHeader}>
              <Text style={TYPOGRAPHY.h2}>Personal Details</Text>
              <Pressable onPress={() => setShowEditProfile(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>
            <Input label="Full Name" value={editName} onChangeText={setEditName} />
            <Input
              label="Phone Number"
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
            />
            <Button title="Save Changes" onPress={handleSaveProfile} />
          </View>
        </View>
      </Modal>

      {/* Add Address Modal */}
      <Modal visible={showAddAddress} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.sectionHeader}>
              <Text style={TYPOGRAPHY.h2}>Add Saved Address</Text>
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
            <Button title="Save Address" onPress={handleSaveAddress} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: 32,
  },
  userCard: {
    padding: SPACING.lg,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 18,
  },
  phone: {
    ...TYPOGRAPHY.micro,
    color: COLORS.primary,
    marginTop: 2,
  },
  editPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  editPillText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  statsCard: {
    flexDirection: 'row',
    paddingVertical: SPACING.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.borderLight,
  },
  statVal: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  statLbl: {
    ...TYPOGRAPHY.micro,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  sectionCard: {
    gap: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addLink: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  addrActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: 6,
  },
  menuText: {
    ...TYPOGRAPHY.bodyMedium,
    flex: 1,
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
