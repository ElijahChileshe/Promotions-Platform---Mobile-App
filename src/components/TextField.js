import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export default function TextField({
  label,
  error,
  secure = false,
  secureTextEntry,
  ...inputProps
}) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const styles = createStyles(colors);
  const isSecure = secure || Boolean(secureTextEntry);

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, error ? styles.inputWrapError : null]}>
        <TextInput
          {...inputProps}
          secureTextEntry={isSecure && !visible}
          placeholderTextColor={colors.faint}
          style={styles.input}
        />
        {isSecure ? (
          <Pressable
            onPress={() => setVisible((current) => !current)}
            hitSlop={8}
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          >
            <Ionicons
              name={visible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.faint}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 50,
    },
    inputWrapError: {
      borderColor: colors.danger,
    },
    input: {
      flex: 1,
      fontSize: 15,
      color: colors.text,
      height: '100%',
    },
    error: {
      marginTop: SPACING.xs,
      fontSize: 12,
      fontWeight: '600',
      color: colors.danger,
    },
  });
}
