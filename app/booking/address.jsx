import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddressCard } from '../../components/AddressCard';
import { AddressForm } from '../../components/AddressForm';
import { BookingFlowHeader } from '../../components/BookingFlowHeader';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { ListSkeleton } from '../../components/Skeleton';
import { StepIndicator } from '../../components/StepIndicator';
import { COLORS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';

export default function AddressSelectionScreen() {
  const { fromSummary } = useLocalSearchParams();
  const navigation = useNavigation();
  const isEditingFromSummary = fromSummary === 'true';

  const {
    draft,
    updateDraft,
    resetDraft,
    addresses,
    isLoadingAddresses,
    refreshAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
  } = useBooking();

  const [selectedId, setSelectedId] = useState(
    draft.address?.id || addresses[0]?.id || null,
  );
  const [notes, setNotes] = useState(draft.notes || '');

  const [formVisible, setFormVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressServerErrors, setAddressServerErrors] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [actionError, setActionError] = useState(null);

  const activeAddress =
    addresses.find((a) => a.id === selectedId) || addresses[0] || null;

  const handleConfirmDiscard = useCallback(() => {
    setShowLeaveConfirm(false);
    resetDraft();
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore');
    }
  }, [navigation, resetDraft]);

  const handleSaveAddress = async (formValues) => {
    setSavingAddress(true);
    setActionError(null);
    setAddressServerErrors(null);
    try {
      if (formValues.id) {
        const updated = await updateAddress(formValues.id, formValues);
        setSelectedId(updated.id);
      } else {
        const created = await addAddress(formValues);
        setSelectedId(created.id);
      }
      setFormVisible(false);
      setEditingAddress(null);
    } catch (err) {
      if (err?.fieldErrors) {
        setAddressServerErrors(err.fieldErrors);
      } else {
        setActionError(err?.message || 'Unable to save address.');
      }
    } finally {
      setSavingAddress(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAddress(deleteTarget.id);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err?.message || 'Unable to delete address.');
    } finally {
      setDeleting(false);
    }
  };

  const handleContinue = () => {
    if (!activeAddress) return;
    updateDraft({
      address: activeAddress,
      notes: notes.trim(),
    });
    if (isEditingFromSummary) {
      router.back();
    } else {
      router.push('/booking/summary');
    }
  };

  if (!draft.service) {
    return (
      <SafeAreaView style={styles.center}>
        <EmptyState
          icon="location-outline"
          title="No active booking draft"
          subtitle="Select a service first to continue."
          actionLabel="Browse Services"
          onActionPress={() => router.replace('/(tabs)/explore')}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <BookingFlowHeader
        title="Service Address"
        onClose={() => setShowLeaveConfirm(true)}
      />

      <StepIndicator currentStep={3} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Text style={TYPOGRAPHY.h3}>Saved Addresses</Text>
            <Pressable
              onPress={() => {
                setEditingAddress(null);
                setFormVisible(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add new address"
              style={styles.addBtn}>
              <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
              <Text style={styles.addBtnText}>Add New</Text>
            </Pressable>
          </View>

          {actionError ? (
            <ErrorState
              title="Address action failed"
              message={actionError}
              onRetry={() => {
                setActionError(null);
                refreshAddresses();
              }}
            />
          ) : null}

          {isLoadingAddresses ? (
            <ListSkeleton count={2} />
          ) : addresses.length === 0 ? (
            <EmptyState
              icon="location-outline"
              title="No saved addresses"
              subtitle="Add your home or office address so the professional can reach you."
              actionLabel="Add New Address"
              onActionPress={() => {
                setEditingAddress(null);
                setFormVisible(true);
              }}
            />
          ) : (
            <View style={styles.addressList}>
              {addresses.map((addr) => (
                <AddressCard
                  key={addr.id}
                  address={addr}
                  selected={activeAddress?.id === addr.id}
                  onSelect={(picked) => setSelectedId(picked.id)}
                  onEdit={(target) => {
                    setEditingAddress(target);
                    setFormVisible(true);
                  }}
                  onDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </View>
          )}

          <Input
            label="Notes for professional (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g., Gate code #4521, call on arrival, parking near block B"
            multiline
            numberOfLines={3}
          />
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
          <Button
            title={isEditingFromSummary ? 'Save Address' : 'Continue to Summary'}
            disabled={!activeAddress}
            onPress={handleContinue}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>

      <AddressForm
        visible={formVisible}
        initialAddress={editingAddress}
        saving={savingAddress}
        serverErrors={addressServerErrors}
        onSave={handleSaveAddress}
        onClose={() => {
          setFormVisible(false);
          setEditingAddress(null);
          setAddressServerErrors(null);
        }}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete address?"
        message={`Remove "${deleteTarget?.label}" (${deleteTarget?.line1}) from saved addresses?`}
        confirmLabel="Delete"
        cancelLabel="Keep"
        confirmVariant="danger"
        icon="trash-outline"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        visible={showLeaveConfirm}
        title="Discard booking?"
        message="If you leave now, your current booking selections will be cleared."
        confirmLabel="Discard"
        cancelLabel="Stay"
        confirmVariant="danger"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowLeaveConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  headerCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
  },
  addBtnText: {
    ...TYPOGRAPHY.captionBold,
    color: COLORS.primary,
  },
  addressList: {
    gap: SPACING.md,
  },
  bottomBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
