import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { getPromotion } from '../api/promotionApi';
import { getApiErrorMessage } from '../api/apiClient';
import {
  discountLabel,
  formatDateTime,
  formatPrice,
  resolveImageUrl,
} from '../utils/format';

export default function PromotionDetailsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, isFavorite, toggleFavorite } = useAuth();
  const { id } = route.params;
  const [promotion, setPromotion] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await getPromotion(id);
      setPromotion(result);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Unable to load this promotion right now. Please try again.',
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
    return <LoadingIndicator label="Loading promotion…" />;
  }

  if (error || !promotion) {
    return (
      <View style={styles.center}>
        <ErrorMessage
          message={error || 'This promotion is no longer available.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
        <EmptyState
          title="Promotion unavailable"
          message="It may have ended or been removed by the business."
        />
      </View>
    );
  }

  const bannerUri = resolveImageUrl(promotion.bannerUrl);
  const saved = isFavorite(promotion.id);

  async function handleFavoritePress() {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    await toggleFavorite(promotion.id).catch(() => {});
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {bannerUri && !imageFailed ? (
        <Image
          source={{ uri: bannerUri }}
          style={styles.banner}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.banner, styles.bannerPlaceholder]}>
          <Ionicons name="pricetag-outline" size={44} color={colors.faint} />
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{promotion.title}</Text>
          <Pressable
            onPress={handleFavoritePress}
            style={({ pressed }) => [
              styles.saveButton,
              saved && styles.saveButtonActive,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from saved promotions' : 'Save promotion'}
            accessibilityState={{ selected: saved }}
          >
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={18}
              color={saved ? '#FFFFFF' : colors.primaryDark}
            />
            <Text style={[styles.saveButtonText, saved && styles.saveButtonTextActive]}>
              {saved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>
        </View>

        {promotion.business ? (
          <Pressable
            onPress={() =>
              navigation.navigate('BusinessDetails', {
                id: promotion.business.id,
              })
            }
            style={({ pressed }) => [
              styles.businessRow,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <View style={styles.businessAvatar}>
              <Ionicons name="business-outline" size={18} color={colors.primaryDark} />
            </View>
            <View style={styles.businessText}>
              <Text style={styles.businessName}>{promotion.business.name}</Text>
              <Text style={styles.businessHint}>View business</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Pressable>
        ) : null}

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Starts</Text>
            <Text style={styles.metaValue}>{formatDateTime(promotion.startAt)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Ends</Text>
            <Text style={styles.metaValue}>{formatDateTime(promotion.endAt)}</Text>
          </View>
        </View>

        {(promotion.towns ?? []).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available in</Text>
            <View style={styles.chipRow}>
              {promotion.towns.map((town) => (
                <View key={town} style={styles.townChip}>
                  <Ionicons name="location-outline" size={12} color={colors.primaryDark} />
                  <Text style={styles.townChipText}>{town}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {promotion.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this promotion</Text>
            <Text style={styles.description}>{promotion.description}</Text>
          </View>
        ) : null}

        {promotion.type === 'bogo' && promotion.bogoBuyQuantity ? (
          <View style={styles.bogoBox}>
            <Ionicons name="gift-outline" size={18} color={colors.primaryDark} />
            <Text style={styles.bogoText}>
              Buy {promotion.bogoBuyQuantity} and get{' '}
              {promotion.bogoFreeQuantity ?? 0} free at participating branches. Unit
              prices stay the same — the free units are added at checkout.
            </Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Eligible products ({promotion.items.length})
          </Text>
          <View style={styles.list}>
            {promotion.items.map((item) => {
              const label = discountLabel(item);
              const itemImage = resolveImageUrl(item.imageUrl);

              return (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    navigation.navigate('ProductDetails', { id: item.productId })
                  }
                  style={({ pressed }) => [
                    styles.itemRow,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                >
                  {itemImage ? (
                    <Image source={{ uri: itemImage }} style={styles.itemImage} resizeMode="cover" />
                  ) : (
                    <View style={[styles.itemImage, styles.itemPlaceholder]}>
                      <Ionicons name="cube-outline" size={20} color={colors.faint} />
                    </View>
                  )}
                  <View style={styles.itemBody}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemCategory}>{item.category}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.promoPrice}>{formatPrice(item.promotionalPrice)}</Text>
                      {Number(item.regularPrice) > Number(item.promotionalPrice) ? (
                        <Text style={styles.regularPrice}>
                          {formatPrice(item.regularPrice)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {label ? (
                    <View style={styles.itemBadge}>
                      <Text style={styles.itemBadgeText}>{label}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {(promotion.branches ?? []).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Participating branches</Text>
            <View style={styles.list}>
              {promotion.branches.map((branch) => (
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
        ) : null}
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
  banner: {
    width: 'auto',
    height: 210,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  bannerPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 30,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  saveButtonActive: {
    backgroundColor: '#E11D48',
    borderColor: '#E11D48',
  },
  saveButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  saveButtonTextActive: {
    color: '#FFFFFF',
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
    opacity: 0.8,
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
  metaGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  metaItem: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 3,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  townChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  townChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  bogoBox: {
    flexDirection: 'row',
    gap: SPACING.md,
    backgroundColor: colors.primarySoft,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'flex-start',
  },
  bogoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primaryDark,
  },
  list: {
    gap: SPACING.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  itemImage: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: colors.surfaceAlt,
  },
  itemPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  itemCategory: {
    fontSize: 12,
    color: colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
  },
  promoPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  regularPrice: {
    fontSize: 12,
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  itemBadge: {
    backgroundColor: colors.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
  },
  itemBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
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
