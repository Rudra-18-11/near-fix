import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

function getInitials(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return 'NF';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileHeader({ user, onEditPress }) {
  const avatarColor = user?.avatarColor || COLORS.primary;
  const displayName = user?.name?.trim() || 'NearFix Customer';
  const phone = user?.phone ? `+91 ${user.phone}` : 'Phone not set';
  const email = user?.email?.trim() || 'Add your email for receipts';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {phone}
          </Text>
          <Text
            style={[styles.meta, !user?.email && styles.metaMuted]}
            numberOfLines={1}>
            {email}
          </Text>
        </View>
      </View>

      {onEditPress ? (
        <Pressable
          onPress={onEditPress}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}>
          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
          <Text style={styles.editBtnText}>Edit profile</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: SPACING.xxxl * 2,
    height: SPACING.xxxl * 2,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...TYPOGRAPHY.h2,
    color: COLORS.white,
  },
  info: {
    flex: 1,
    gap: SPACING.xs / 2,
  },
  name: {
    ...TYPOGRAPHY.h2,
    color: COLORS.ink,
  },
  meta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkSecondary,
  },
  metaMuted: {
    color: COLORS.inkMuted,
  },
  editBtn: {
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  editBtnText: {
    ...TYPOGRAPHY.bodySemi,
    color: COLORS.primary,
  },
  pressed: {
    opacity: 0.85,
  },
});
