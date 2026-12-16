import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

export function SearchBar({
  value = '',
  onChangeText,
  onPress,
  onFocus,
  onBlur,
  onSubmitEditing,
  placeholder = 'Search plumbing, AC service, cleaning...',
  inputRef,
  autoFocus = false,
  accessibilityLabel = 'Search home services',
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.container, pressed && styles.pressed]}>
        <Ionicons name="search" size={18} color={COLORS.inkMuted} />
        <Text style={styles.placeholder} numberOfLines={1}>
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <Ionicons name="search" size={18} color={COLORS.inkMuted} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={COLORS.inkMuted}
        autoFocus={autoFocus}
        returnKeyType="search"
        accessibilityLabel={accessibilityLabel}
        style={styles.input}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText?.('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clearBtn}>
          <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  placeholder: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkMuted,
    flex: 1,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    padding: 0,
  },
  clearBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
