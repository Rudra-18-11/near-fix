import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { isValidPincode } from '../utils/validators';
import { Button } from './Button';
import { Input } from './Input';

const LABELS = ['Home', 'Work', 'Other'];

export function AddressForm({
  visible,
  initialAddress = null,
  saving = false,
  serverErrors = null,
  onSave,
  onClose,
}) {
  const [wasVisible, setWasVisible] = useState(visible);
  const [prevServerErrors, setPrevServerErrors] = useState(serverErrors);
  const [label, setLabel] = useState(initialAddress?.label || 'Home');
  const [line1, setLine1] = useState(initialAddress?.line1 || '');
  const [line2, setLine2] = useState(initialAddress?.line2 || '');
  const [landmark, setLandmark] = useState(initialAddress?.landmark || '');
  const [city, setCity] = useState(initialAddress?.city || 'Bengaluru');
  const [pincode, setPincode] = useState(initialAddress?.pincode || '');
  const [isDefault, setIsDefault] = useState(Boolean(initialAddress?.isDefault));
  const [errors, setErrors] = useState({});
  const [isLocating, setIsLocating] = useState(false);
  const [locError, setLocError] = useState('');

  if (serverErrors !== prevServerErrors) {
    setPrevServerErrors(serverErrors);
    if (serverErrors && typeof serverErrors === 'object') {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }

  if (visible && !wasVisible) {
    setWasVisible(true);
    setLabel(initialAddress?.label || 'Home');
    setLine1(initialAddress?.line1 || '');
    setLine2(initialAddress?.line2 || '');
    setLandmark(initialAddress?.landmark || '');
    setCity(initialAddress?.city || 'Bengaluru');
    setPincode(initialAddress?.pincode || '');
    setIsDefault(Boolean(initialAddress?.isDefault));
    setErrors({});
    setLocError('');
  } else if (!visible && wasVisible) {
    setWasVisible(false);
  }

  const handleUseCurrentLocation = async () => {
    setLocError('');
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocError('Location permission denied. Please enter your address manually.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const places = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      const place = places?.[0];
      if (place) {
        const streetParts = [place.streetNumber, place.street, place.district]
          .filter(Boolean)
          .join(', ');
        if (streetParts) setLine2(streetParts);
        if (place.city || place.subregion) setCity(place.city || place.subregion);
        if (place.postalCode && isValidPincode(place.postalCode)) {
          setPincode(place.postalCode);
        }
      }
    } catch {
      setLocError('Unable to fetch GPS location right now.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleSubmit = () => {
    const nextErrors = {};
    if (line1.trim().length < 3) {
      nextErrors.line1 = 'Enter flat, house number, or building name';
    }
    if (line2.trim().length < 3) {
      nextErrors.line2 = 'Enter street, road, or locality name';
    }
    if (city.trim().length < 2) {
      nextErrors.city = 'Enter city name';
    }
    if (!isValidPincode(pincode)) {
      nextErrors.pincode = 'Enter a valid 6-digit pincode';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave?.({
      id: initialAddress?.id,
      label,
      line1: line1.trim(),
      line2: line2.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      isDefault,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Text style={TYPOGRAPHY.h2}>
              {initialAddress ? 'Edit Address' : 'Add New Address'}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close address form"
              style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={COLORS.ink} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Button
              title={isLocating ? 'Detecting Location...' : 'Use Current Location'}
              variant="outline"
              loading={isLocating}
              onPress={handleUseCurrentLocation}
              icon={<Ionicons name="locate" size={18} color={COLORS.primary} />}
            />
            {locError ? <Text style={styles.locError}>{locError}</Text> : null}

            <View style={styles.labelSection}>
              <Text style={styles.sectionLabel}>Save address as</Text>
              <View style={styles.chipsRow}>
                {LABELS.map((item) => {
                  const selected = label === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setLabel(item)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.labelChip,
                        selected && styles.labelChipSelected,
                      ]}>
                      <Text
                        style={[
                          styles.labelChipText,
                          selected && styles.labelChipTextSelected,
                        ]}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Input
              label="House / Flat / Building *"
              value={line1}
              onChangeText={(text) => {
                setLine1(text);
                if (errors.line1) setErrors((e) => ({ ...e, line1: null }));
              }}
              placeholder="e.g., Flat 402, Greenview Residency"
              error={errors.line1}
            />

            <Input
              label="Area / Street / Sector *"
              value={line2}
              onChangeText={(text) => {
                setLine2(text);
                if (errors.line2) setErrors((e) => ({ ...e, line2: null }));
              }}
              placeholder="e.g., 12th Main, Indiranagar"
              error={errors.line2}
            />

            <Input
              label="Landmark (optional)"
              value={landmark}
              onChangeText={setLandmark}
              placeholder="e.g., Near CMH Metro Station"
            />

            <View style={styles.twoCol}>
              <View style={styles.halfCol}>
                <Input
                  label="City *"
                  value={city}
                  onChangeText={(text) => {
                    setCity(text);
                    if (errors.city) setErrors((e) => ({ ...e, city: null }));
                  }}
                  placeholder="Bengaluru"
                  error={errors.city}
                />
              </View>
              <View style={styles.halfCol}>
                <Input
                  label="Pincode *"
                  value={pincode}
                  onChangeText={(text) => {
                    setPincode(text.replace(/\D/g, '').slice(0, 6));
                    if (errors.pincode) setErrors((e) => ({ ...e, pincode: null }));
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="560038"
                  error={errors.pincode}
                />
              </View>
            </View>

            <Pressable
              onPress={() => setIsDefault((prev) => !prev)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isDefault }}
              style={styles.defaultRow}>
              <Ionicons
                name={isDefault ? 'checkbox' : 'square-outline'}
                size={22}
                color={isDefault ? COLORS.primary : COLORS.inkMuted}
              />
              <Text style={styles.defaultLabel}>Set as default address</Text>
            </Pressable>
          </ScrollView>

          <View style={styles.footer}>
            <Button
              title={initialAddress ? 'Save Changes' : 'Save Address'}
              loading={saving}
              onPress={handleSubmit}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  locError: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
  },
  labelSection: {
    gap: SPACING.xs,
  },
  sectionLabel: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.ink,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  labelChip: {
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  labelChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  labelChipText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.inkSecondary,
  },
  labelChipTextSelected: {
    color: COLORS.white,
  },
  twoCol: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfCol: {
    flex: 1,
  },
  defaultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 44,
  },
  defaultLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.ink,
  },
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
});
