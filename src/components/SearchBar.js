import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

/**
 * Controlled search input. `value`/`onChangeText` are optional; when not
 * provided the bar manages its own text and reports via onSearch on submit
 * and on debounced typing handled by the parent through onChangeText.
 */
export default function SearchBar({
  placeholder = 'Search promotions, products, shops…',
  value,
  onChangeText,
  onSearch,
}) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [internalValue, setInternalValue] = useState('');
  const currentValue = value !== undefined ? value : internalValue;

  function handleChange(text) {
    if (value === undefined) {
      setInternalValue(text);
    }
    onChangeText?.(text);
  }

  function handleClear() {
    if (value === undefined) {
      setInternalValue('');
    }
    onChangeText?.('');
    onSearch?.('');
  }

  return (
    <View style={styles.container}>
      <Ionicons name="search" size={18} color={colors.faint} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        value={currentValue}
        onChangeText={handleChange}
        onSubmitEditing={(event) => onSearch?.(event.nativeEvent.text)}
        returnKeyType="search"
        autoCorrect={false}
      />
      {currentValue ? (
        <Pressable onPress={handleClear} hitSlop={8} accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={18} color={colors.faint} />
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    height: 52,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  });
}
