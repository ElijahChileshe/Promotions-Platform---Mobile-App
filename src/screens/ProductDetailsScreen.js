import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { getProduct } from '../api/productApi';
import { getApiErrorMessage } from '../api/apiClient';
import {
  formatDate,
  formatPrice,
  resolveImageUrl,
} from '../utils/format';

export default function ProductDetailsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { id } = route.params;
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await getProduct(id);
      setProduct(result);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Unable to load this product right now. Please try again.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (isLoading) {
    return <LoadingIndicator label="Loading product…" />;
  }

  if (error || !product) {
    return (
      <View style={styles.center}>
        <ErrorMessage
          message={error || 'This product is no longer available.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      </View>
    );
  }

  const imageUri = resolveImageUrl(product.imageUrl);
  const hasPromo = product.bestPrice !== null && product.bestPrice !== undefined;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {imageUri && !imageFailed ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Ionicons name="cube-outline" size={44} color={colors.faint} />
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.chipRow}>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryChipText}>{product.category}</Text>
          </View>
          {product.sku ? (
            <Text style={styles.sku}>SKU {product.sku}</Text>
          ) : null}
        </View>

        <Text style={styles.title}>{product.name}</Text>

        <View style={styles.priceCard}>
          {hasPromo ? (
            <>
              <Text style={styles.promoPrice}>{formatPrice(product.bestPrice)}</Text>
              <Text style={styles.regularPrice}>
                {formatPrice(product.regularPrice)}
              </Text>
              <View style={styles.promoBadge}>
                <Text style={styles.promoBadgeText}>On promotion now</Text>
              </View>
            </>
          ) : (
            <Text style={styles.promoPrice}>{formatPrice(product.regularPrice)}</Text>
          )}
        </View>

        {product.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>
        ) : null}

        {product.business ? (
          <Pressable
            onPress={() =>
              navigation.navigate('BusinessDetails', { id: product.business.id })
            }
            style={({ pressed }) => [styles.businessRow, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <View style={styles.businessAvatar}>
              <Ionicons name="business-outline" size={18} color={colors.primaryDark} />
            </View>
            <View style={styles.businessText}>
              <Text style={styles.businessName}>{product.business.name}</Text>
              <Text style={styles.businessHint}>View business</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Pressable>
        ) : null}

        {(product.promotions ?? []).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available promotions</Text>
            <View style={styles.stack}>
              {product.promotions.map((promotion) => (
                <Pressable
                  key={promotion.id}
                  onPress={() =>
                    navigation.navigate('PromotionDetails', { id: promotion.id })
                  }
                  style={({ pressed }) => [styles.promoRow, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <View style={styles.promoBody}>
                    <Text style={styles.promoTitle} numberOfLines={1}>
                      {promotion.title}
                    </Text>
                    <Text style={styles.promoMeta}>
                      Ends {formatDate(promotion.endAt)}
                    </Text>
                  </View>
                  <View style={styles.promoPrices}>
                    <Text style={styles.promoValue}>
                      {formatPrice(promotion.promotionalPrice)}
                    </Text>
                    <Text style={styles.promoRegular}>
                      {formatPrice(promotion.regularPrice)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {(product.branches ?? []).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available at</Text>
            <View style={styles.stack}>
              {product.branches.map((branch) => (
                <View key={branch.id} style={styles.branchRow}>
                  <Ionicons name="storefront-outline" size={18} color={colors.primaryDark} />
                  <View>
                    <Text style={styles.branchName}>{branch.name}</Text>
                    <Text style={styles.branchCity}>{branch.city}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <EmptyState
            title="Availability not listed"
            message="This product has no branch availability listed yet."
          />
        )}
      </View>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: SPACING.xl * 2,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
  },
  image: {
    width: 'auto',
    height: 250,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  categoryChip: {
    backgroundColor: colors.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  sku: {
    fontSize: 12,
    color: colors.muted,
    fontFamily: 'monospace',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 30,
  },
  priceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  promoPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  regularPrice: {
    fontSize: 15,
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  promoBadge: {
    marginLeft: 'auto',
    backgroundColor: colors.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  promoBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#334155',
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  pressed: {
    opacity: 0.85,
  },
  businessAvatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessText: {
    flex: 1,
    gap: 2,
  },
  businessName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  businessHint: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  stack: {
    gap: SPACING.sm,
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  promoBody: {
    flex: 1,
    gap: 2,
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  promoMeta: {
    fontSize: 12,
    color: colors.muted,
  },
  promoPrices: {
    alignItems: 'flex-end',
    gap: 1,
  },
  promoValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  promoRegular: {
    fontSize: 12,
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  branchName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  branchCity: {
    fontSize: 12,
    color: colors.muted,
  },
  });
}
