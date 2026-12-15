import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export default function LoadingIndicator({ label = 'Loading…' }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  label: {
    color: colors.muted,
    fontSize: 14,
  },
  });
}
