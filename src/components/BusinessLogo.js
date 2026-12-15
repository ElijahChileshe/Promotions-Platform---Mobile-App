import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { resolveImageUrl } from '../utils/format';

/**
 * A business's uploaded logo, falling back to its initials until a logo
 * is uploaded (or if the image fails to load).
 */
export default function BusinessLogo({ business, size = 48, style }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const uri = resolveImageUrl(business?.logoUrl);
  const initials = (business?.name ?? '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

  const frame = {
    width: size,
    height: size,
    borderRadius: Math.max(4, Math.round(size * 0.28)),
  };

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={[styles.image, frame, style]}
        resizeMode="contain"
        onError={() => setFailed(true)}
        accessibilityLabel={business?.name ? `${business.name} logo` : 'Business logo'}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        frame,
        { backgroundColor: colors.primarySoft },
        style,
      ]}
      accessibilityLabel={business?.name ?? 'Business'}
    >
      <Text
        style={[
          styles.fallbackText,
          { color: colors.primaryDark, fontSize: Math.max(10, Math.round(size * 0.34)) },
        ]}
      >
        {initials || 'B'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: '#FFFFFF',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontWeight: '800',
  },
});
