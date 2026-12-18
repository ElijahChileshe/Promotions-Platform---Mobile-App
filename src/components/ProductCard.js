import React, { useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { formatPrice, resolveImageUrl } from '../utils/format';

export default function ProductCard({ product, onPress, onMessage, style }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [failedImages, setFailedImages] = useState({});
  const [activeImage, setActiveImage] = useState(0);
  const [imageWidth, setImageWidth] = useState(0);
  const scrollRef = useRef(null);
  const imageUrls = useMemo(() => {
    const raw = Array.isArray(product.images) && product.images.length > 0 ? product.images : (product.imageUrl ? [product.imageUrl] : []);
    return raw.map(resolveImageUrl).filter(Boolean);
  }, [product.images, product.imageUrl]);
  const hasPromo =
    product.bestPrice !== null && product.bestPrice !== undefined;
  const visibility = product.visibility;

  function scrollToImage(index) {
    if (!scrollRef.current || !imageWidth) return;
    const next = Math.max(0, Math.min(index, imageUrls.length - 1));
    scrollRef.current.scrollTo({ x: next * imageWidth, animated: true });
    setActiveImage(next);
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      accessibilityRole="button"
      accessibilityLabel={`View product ${product.name}`}
    >
      <View style={styles.imageWrap} onLayout={(e) => setImageWidth(e.nativeEvent.layout.width)}>
        {imageUrls.length > 0 ? (
          <>
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                if (!imageWidth) return;
                setActiveImage(Math.round(e.nativeEvent.contentOffset.x / imageWidth));
              }}
            >
              {imageUrls.map((uri, index) => (
                failedImages[index] ? (
                  <View key={`${uri}-${index}`} style={[styles.image, styles.imagePlaceholder, imageWidth ? { width: imageWidth } : null]}>
                    <Ionicons name="cube-outline" size={24} color={colors.faint} />
                  </View>
                ) : (
                  <Image
                    key={`${uri}-${index}`}
                    source={{ uri }}
                    style={[styles.image, imageWidth ? { width: imageWidth } : null]}
                    resizeMode="cover"
                    onError={() => setFailedImages((c) => ({ ...c, [index]: true }))}
                  />
                )
              ))}
            </ScrollView>
            {imageUrls.length > 1 ? (
              <>
                <Pressable
                  onPress={(e) => { e?.stopPropagation?.(); scrollToImage(activeImage - 1); }}
                  style={({ pressed }) => [styles.navBtn, styles.navLeft, pressed && styles.navPressed, activeImage === 0 && styles.navDisabled]}
                  accessibilityRole="button"
                  accessibilityLabel="Previous image"
                >
                  <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
                </Pressable>
                <Pressable
                  onPress={(e) => { e?.stopPropagation?.(); scrollToImage(activeImage + 1); }}
                  style={({ pressed }) => [styles.navBtn, styles.navRight, pressed && styles.navPressed, activeImage === imageUrls.length - 1 && styles.navDisabled]}
                  accessibilityRole="button"
                  accessibilityLabel="Next image"
                >
                  <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                </Pressable>
                <View style={styles.dotsRow}>
                  {imageUrls.map((_, index) => (
                    <View key={index} style={[styles.dot, index === activeImage && styles.dotActive]} />
                  ))}
                </View>
              </>
            ) : null}
          </>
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
  navBtn: {
    position: 'absolute',
    top: '45%',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLeft: { left: 8 },
  navRight: { right: 8 },
  navPressed: { opacity: 0.85 },
  navDisabled: { opacity: 0.35 },
  dotsRow: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    width: 14,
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
