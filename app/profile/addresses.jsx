import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddressCard } from '../../components/AddressCard';
import { AddressForm } from '../../components/AddressForm';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ListSkeleton } from '../../components/Skeleton';
import { COLORS, SPACING } from '../../constants/theme';
import { useBooking } from '../../hooks/useBooking';

const SAFE_EDGES = ['bottom'];

export default function SavedAddressesScreen() {
  const {
    addresses,
    refreshAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
  } = useBooking();

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [formVisible, setFormVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [addressServerErrors, setAddressServerErrors] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAddresses = useCallback(async () => {
    try {
      await refreshAddresses();
      setError(null);
    } catch (err) {
      setError(err?.message || 'Unable to load saved addresses right now.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [refreshAddresses]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await refreshAddresses();
        if (active) setError(null);
      } catch (err) {
        if (active) {
          setError(err?.message || 'Unable to load saved addresses right now.');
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
  }, [refreshAddresses]);

  const handleOpenAdd = useCallback(() => {
    setEditingAddress(null);
    setFormVisible(true);
  }, []);

  const handleOpenEdit = useCallback((address) => {
    setEditingAddress(address);
    setFormVisible(true);
  }, []);

  const handleSaveAddress = useCallback(
    async (payload) => {
      if (isSaving) return;
      setIsSaving(true);
      setAddressServerErrors(null);
      try {
        if (editingAddress) {
          await updateAddress(editingAddress.id, payload);
        } else {
          await addAddress(payload);
        }
        setFormVisible(false);
        setEditingAddress(null);
      } catch (err) {
        if (err?.fieldErrors) {
          setAddressServerErrors(err.fieldErrors);
        } else {
          Alert.alert(
            'Could not save address',
            err?.message || 'Please check the details and try again.',
          );
        }
      } finally {
        setIsSaving(false);
      }
    },
    [addAddress, editingAddress, isSaving, updateAddress],
  );

  const handleSetDefault = useCallback(
    async (address) => {
      if (address.isDefault) return;
      try {
        await setDefaultAddress(address.id);
      } catch (err) {
        Alert.alert(
          'Update failed',
          err?.message || 'Could not update default address.',
        );
      }
    },
    [setDefaultAddress],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteAddress(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      Alert.alert(
        'Delete failed',
        err?.message || 'Could not remove this address.',
      );
    } finally {
      setIsDeleting(false);
    }
  }, [deleteAddress, deleteTarget, isDeleting]);

  const renderItem = useCallback(
    ({ item }) => (
      <AddressCard
        address={item}
        selected={Boolean(item.isDefault)}
        onSelect={handleSetDefault}
        onEdit={handleOpenEdit}
        onDelete={setDeleteTarget}
      />
    ),
    [handleOpenEdit, handleSetDefault],
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <ListSkeleton count={3} />
        </View>
      ) : error ? (
        <ErrorState
          title="Couldn't load addresses"
          message={error}
          onRetry={() => {
            setIsLoading(true);
            loadAddresses();
          }}
        />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={
            addresses.length === 0 ? styles.emptyContainer : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                loadAddresses();
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="location-outline"
              title="No saved addresses"
              subtitle="Add your home or office address for faster checkout."
              actionLabel="Add new address"
              onAction={handleOpenAdd}
            />
          }
        />
      )}

      {!isLoading && !error ? (
        <View style={styles.footer}>
          <Button label="Add new address" onPress={handleOpenAdd} />
        </View>
      ) : null}

      <AddressForm
        visible={formVisible}
        initialAddress={editingAddress}
        saving={isSaving}
        serverErrors={addressServerErrors}
        onSave={handleSaveAddress}
        onClose={() => {
          if (!isSaving) {
            setFormVisible(false);
            setEditingAddress(null);
            setAddressServerErrors(null);
          }
        }}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete this address?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.label}" (${deleteTarget.line1}) from saved addresses?`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Keep"
        destructive
        loading={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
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
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
});
