import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { SAVED_CITIES } from '../data/offers';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { SearchBar } from './SearchBar';

export function LocationSheet({
  visible,
  currentLocation,
  isLocating,
  onUseCurrentLocation,
  onConfirmLocation,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [pendingCity, setPendingCity] = useState(null);

  const filteredCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SAVED_CITIES;
    return SAVED_CITIES.filter(
      (c) =>
        c.area.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)
    );
  }, [search]);

  const activeChoice = pendingCity || {
    area: currentLocation?.area,
    city: currentLocation?.city,
    coordinates: currentLocation?.coordinates,
  };

  const handleConfirm = async () => {
    if (pendingCity) {
      await onConfirmLocation(pendingCity);
    }
    setPendingCity(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={TYPOGRAPHY.h2}>Select Service Location</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close location selector"
              style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.ink} />
            </Pressable>
          </View>

          <Pressable
            onPress={async () => {
              const detected = await onUseCurrentLocation();
              if (detected) {
                setPendingCity(null);
                onClose();
              }
            }}
            disabled={isLocating}
            accessibilityRole="button"
            accessibilityLabel="Use current GPS location"
            style={styles.gpsRow}>
            <Ionicons name="locate" size={18} color={COLORS.primary} />
            <Text style={styles.gpsText}>Use current location (GPS)</Text>
            {isLocating ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : null}
          </Pressable>

          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search area or city (e.g. Bengaluru, Mumbai)"
            accessibilityLabel="Search saved cities"
          />

          <FlatList
            data={filteredCities}
            keyExtractor={(item) => item.id}
            style={styles.cityList}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <EmptyState
                icon="location-outline"
                title="No matching areas"
                subtitle="Try searching Bengaluru, Mumbai, Delhi, Hyderabad, or Pune."
              />
            }
            renderItem={({ item }) => {
              const isSelected =
                activeChoice?.area === item.area && activeChoice?.city === item.city;
              return (
                <Pressable
                  onPress={() => setPendingCity(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${item.area}, ${item.city}`}
                  style={[styles.cityRow, isSelected && styles.cityRowSelected]}>
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color={isSelected ? COLORS.primary : COLORS.inkSecondary}
                  />
                  <View style={styles.cityTextWrap}>
                    <Text style={TYPOGRAPHY.bodySemi} numberOfLines={1}>
                      {item.area}
                    </Text>
                    <Text style={TYPOGRAPHY.caption} numberOfLines={1}>
                      {item.city}
                    </Text>
                  </View>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? COLORS.primary : COLORS.inkMuted}
                  />
                </Pressable>
              );
            }}
          />

          <Button
            title="Confirm Location"
            onPress={handleConfirm}
            disabled={!pendingCity && Boolean(currentLocation?.needsSelection)}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  gpsText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
    flex: 1,
  },
  cityList: {
    maxHeight: 280,
  },
  separator: {
    height: SPACING.xs,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 54,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cityRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  cityTextWrap: {
    flex: 1,
  },
});
