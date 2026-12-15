import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export default function ErrorMessage({ message, onRetry }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={20} color={colors.danger} />
      <View style={styles.textWrap}>
        <Text style={styles.message}>{message}</Text>
        {onRetry ? (
          <Pressable onPress={onRetry} style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: SPACING.sm,
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: colors.dangerSoft,
  },
  textWrap: {
    flex: 1,
    gap: SPACING.xs,
  },
  message: {
    color: '#991B1B',
    fontSize: 14,
    lineHeight: 20,
  },
  retry: {
    alignSelf: 'flex-start',
  },
  retryText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  });
}
