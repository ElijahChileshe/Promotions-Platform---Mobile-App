import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useNavigation } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  bestItem,
  discountLabel,
  endsLabel,
  formatPrice,
  resolveImageUrl,
} from '../utils/format';
import BusinessLogo from './BusinessLogo';

/**
 * Customer promotion card. Prices and discounts always come from the
 * backend-calculated item values; nothing is recomputed here.
 */
export default function PromotionCard({ promotion, onPress, style }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const navigation = useNavigation();
  const { user, isFavorite, toggleFavorite } = useAuth();
  const [imageFailed, setImageFailed] = useState(false);
  const saved = isFavorite(promotion.id);

  async function handleFavoritePress() {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    await toggleFavorite(promotion.id).catch(() => {});
  }
  const item = bestItem(promotion);
  const imageUri = resolveImageUrl(promotion.bannerUrl);
  const badge = item ? discountLabel(item) : null;
  const townsLabel = (promotion.towns ?? []).slice(0, 2).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`View promotion ${promotion.title}`}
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
            <Ionicons name="pricetag-outline" size={28} color={colors.faint} />
          </View>
        )}
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
        <Pressable
          onPress={handleFavoritePress}
          style={styles.favoriteButton}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved promotions' : 'Save promotion'}
          accessibilityState={{ selected: saved }}
        >
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={19}
            color={saved ? '#E11D48' : colors.text}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {promotion.title}
        </Text>
        <View style={styles.businessRow}>
          {promotion.business?.logoUrl ? (
            <BusinessLogo business={promotion.business} size={20} />
          ) : null}
          <Text style={styles.business} numberOfLines={1}>
            {promotion.business?.name ?? ''}
            {townsLabel ? ` · ${townsLabel}` : ''}
          </Text>
        </View>

        {item ? (
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(item.promotionalPrice)}</Text>
            {Number(item.regularPrice) > Number(item.promotionalPrice) ? (
              <Text style={styles.regularPrice}>
                {formatPrice(item.regularPrice)}
              </Text>
            ) : null}
          </View>
        ) : null}

        {endsLabel(promotion) ? (
          <Text style={styles.expiry}>{endsLabel(promotion)}</Text>
        ) : null}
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
    aspectRatio: 16 / 10,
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
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  favoriteButton: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: SPACING.md,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  business: {
    flexShrink: 1,
    fontSize: 12,
    color: colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  regularPrice: {
    fontSize: 13,
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  expiry: {
    fontSize: 12,
    color: colors.amber,
    fontWeight: '600',
  },
  });
}
