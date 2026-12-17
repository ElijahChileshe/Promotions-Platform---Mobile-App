import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { formatPrice, resolveImageUrl } from '../utils/format';

export default function ProductCard({ product, onPress, onMessage, style }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = resolveImageUrl(product.imageUrl);
  const hasPromo =
    product.bestPrice !== null && product.bestPrice !== undefined;
  const visibility = product.visibility;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      accessibilityRole="button"
      accessibilityLabel={`View product ${product.name}`}
    >
      <View style={styles.imageWrap}>
        {imageUri && !imageFailed ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons name="cube-outline" size={24} color={colors.faint} />
          </View>
        )}
        {hasPromo ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>On promo</Text>
          </View>
        ) : null}
        {!hasPromo && visibility === 'new_arrival' ? (
          <View style={[styles.badge, styles.newBadge]}>
            <Text style={styles.badgeText}>New arrival</Text>
          </View>
        ) : null}
        {!hasPromo && visibility === 'featured' ? (
          <View style={[styles.badge, styles.featuredBadge]}>
            <Text style={styles.badgeText}>Featured</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {product.category}
          {product.business?.name ? ` · ${product.business.name}` : ''}
        </Text>
        <View style={styles.priceRow}>
          <View style={styles.priceLeft}>
            <Text style={styles.price}>
              {formatPrice(hasPromo ? product.bestPrice : product.regularPrice)}
            </Text>
            {hasPromo ? (
              <Text style={styles.regularPrice}>
                {formatPrice(product.regularPrice)}
              </Text>
            ) : null}
          </View>
          {onMessage ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                onMessage(product);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.messageBtn, pressed && styles.messageBtnPressed]}
              accessibilityRole="button"
              accessibilityLabel={`Message retailer about ${product.name}`}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primaryDark} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: colors.surfaceAlt,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: colors.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
  },
  newBadge: {
    backgroundColor: '#0EA5E9',
  },
  featuredBadge: {
    backgroundColor: '#D97706',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: SPACING.md,
    gap: 3,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    color: colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginTop: 4,
  },
  priceLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    flex: 1,
  },
  messageBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBtnPressed: {
    opacity: 0.7,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  regularPrice: {
    fontSize: 12,
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  });
}
