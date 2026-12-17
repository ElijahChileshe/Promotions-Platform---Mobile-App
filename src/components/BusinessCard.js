import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import BusinessLogo from './BusinessLogo';

export default function BusinessCard({ business, onPress, style }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const cities = (business.cities ?? []).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      accessibilityRole="button"
      accessibilityLabel={`View business ${business.name}`}
    >
      <BusinessLogo business={business} size={64} style={styles.logo} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {business.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {cities || 'Zambia'}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {business.promotionCount ?? 0} active promotion
          {business.promotionCount === 1 ? '' : 's'} · {business.productCount ?? 0} products
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  logo: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.85,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    color: colors.muted,
  },
  });
}
