import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

const logoSource = require('../../assets/icon.png');

/**
 * Brand mark: the app icon asset, optionally with the wordmark.
 * variant="hero" stacks a large centred logo (auth screens);
 * default renders a compact row (headers).
 */
export default function Logo({ variant = 'row' }) {
  const { colors } = useTheme();

  if (variant === 'hero') {
    return (
      <View style={styles.hero}>
        <Image source={logoSource} style={styles.heroIcon} resizeMode="cover" />
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          Promotions Platform
        </Text>
        <Text style={[styles.heroTagline, { color: colors.muted }]}>
          Deals near you, across Zambia
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Image source={logoSource} style={styles.rowIcon} resizeMode="cover" />
      <View style={styles.rowText}>
        <Text
          style={[styles.rowTitle, { color: colors.text }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          Promotions Platform
        </Text>
        <Text
          style={[styles.rowTagline, { color: colors.muted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          Deals near you, across Zambia
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minWidth: 0,
  },
  rowText: {
    flexShrink: 1,
    minWidth: 0,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
  },
  rowTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  rowTagline: {
    fontSize: 12,
  },
  hero: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  heroIcon: {
    width: 88,
    height: 88,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  heroTagline: {
    fontSize: 14,
  },
});
