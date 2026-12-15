import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export default function FlashMessage({ tone = 'success', message, onDismiss }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  if (!message) {
    return null;
  }

  const isError = tone === 'error';

  return (
    <View
      style={[styles.container, isError ? styles.errorContainer : styles.successContainer]}
      accessibilityRole={isError ? 'alert' : undefined}
      accessibilityLiveRegion={isError ? 'assertive' : 'polite'}
    >
      <Ionicons
        name={isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={18}
        color={isError ? colors.danger : colors.primaryDark}
      />
      <Text style={[styles.message, isError ? styles.errorText : styles.successText]}>
        {message}
      </Text>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8} accessibilityLabel="Dismiss">
          <Ionicons name="close" size={16} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      borderWidth: 1,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
    },
    successContainer: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.border,
    },
    errorContainer: {
      backgroundColor: colors.dangerSoft,
      borderColor: colors.border,
    },
    message: {
      flex: 1,
      fontSize: 14,
      lineHeight: 19,
    },
    successText: {
      color: colors.primaryDark,
    },
    errorText: {
      color: colors.danger,
    },
  });
}
