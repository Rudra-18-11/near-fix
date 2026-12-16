import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

const SAFE_EDGES = ['bottom'];

export function LegalDocumentView({ title, updatedAt, sections }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={SAFE_EDGES}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerBlock}>
          <Text style={styles.title}>{title}</Text>
          {updatedAt ? (
            <Text style={styles.updatedAt}>{updatedAt}</Text>
          ) : null}
        </View>

        {sections.map((section) => (
          <View key={section.heading} style={styles.card}>
            <Text style={styles.heading}>{section.heading}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  headerBlock: {
    gap: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.ink,
  },
  updatedAt: {
    ...TYPOGRAPHY.caption,
    color: COLORS.inkMuted,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  heading: {
    ...TYPOGRAPHY.h3,
    color: COLORS.ink,
  },
  body: {
    ...TYPOGRAPHY.body,
    color: COLORS.inkSecondary,
  },
});
