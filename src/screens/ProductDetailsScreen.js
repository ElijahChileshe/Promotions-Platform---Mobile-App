import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import BusinessLogo from '../components/BusinessLogo';
import LoadingIndicator from '../components/LoadingIndicator';
import AddToListModal from '../components/AddToListModal';
import { getProduct } from '../api/productApi';
import { getOrCreateConversation } from '../api/messagingApi';
import { getApiErrorMessage } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  formatPrice,
  resolveImageUrl,
} from '../utils/format';

const IMAGE_WIDTH = Dimensions.get('window').width - (SPACING.lg * 2);

export default function ProductDetailsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { id } = route.params;
  const { user } = useAuth();
  const [chatBusy, setChatBusy] = useState(false);
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [showAddToList, setShowAddToList] = useState(false);
  const galleryRef = useRef(null);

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

  useEffect(() => {
    setActiveImage(0);
    setFailedImages({});
  }, [product?.id]);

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

  const imageUrls = (Array.isArray(product.images) && product.images.length > 0 ? product.images : (product.imageUrl ? [product.imageUrl] : []))
    .map((u) => resolveImageUrl(u))
    .filter(Boolean);
  const hasPromo = product.bestPrice !== null && product.bestPrice !== undefined;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {imageUrls.length > 0 ? (
        <View>
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled={false}
            snapToInterval={IMAGE_WIDTH + (SPACING.lg * 2)}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const interval = IMAGE_WIDTH + (SPACING.lg * 2);
              setActiveImage(Math.round(e.nativeEvent.contentOffset.x / interval));
            }}
          >
            {imageUrls.map((uri, index) => (
              failedImages[index] ? (
                <View key={`${uri}-${index}`} style={[styles.image, styles.imagePlaceholder]}>
                  <Ionicons name="cube-outline" size={44} color={colors.faint} />
                </View>
              ) : (
                <Image
                  key={`${uri}-${index}`}
                  source={{ uri }}
                  style={styles.image}
                  resizeMode="cover"
                  onError={() => setFailedImages((c) => ({ ...c, [index]: true }))}
                />
              )
            ))}
          </ScrollView>
          {imageUrls.length > 1 ? (
            <>
              <Pressable
                onPress={() => {
                  const next = Math.max(0, activeImage - 1);
                  galleryRef.current?.scrollTo({ x: next * (IMAGE_WIDTH + SPACING.lg * 2), animated: true });
                  setActiveImage(next);
                }}
                style={({ pressed }) => [styles.navBtn, styles.navLeft, pressed && { opacity: 0.85 }, activeImage === 0 && { opacity: 0.35 }]}
                accessibilityRole="button"
                accessibilityLabel="Previous image"
              >
                <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => {
                  const next = Math.min(imageUrls.length - 1, activeImage + 1);
                  galleryRef.current?.scrollTo({ x: next * (IMAGE_WIDTH + SPACING.lg * 2), animated: true });
                  setActiveImage(next);
                }}
                style={({ pressed }) => [styles.navBtn, styles.navRight, pressed && { opacity: 0.85 }, activeImage === imageUrls.length - 1 && { opacity: 0.35 }]}
                accessibilityRole="button"
                accessibilityLabel="Next image"
              >
                <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
              </Pressable>
              <View style={styles.dotsRow}>
                {imageUrls.map((_, index) => (
                  <View key={index} style={[styles.dot, index === activeImage && styles.dotActive]} />
                ))}
              </View>
            </>
          ) : null}
        </View>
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

        <Pressable
          onPress={() => {
            if (!user) { navigation.navigate('Login'); return; }
            setShowAddToList(true);
          }}
          style={({ pressed }) => [styles.addListBtn, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Ionicons name="cart-outline" size={18} color={colors.onPrimary} />
          <Text style={styles.addListBtnText}>Add to shopping list</Text>
        </Pressable>

        {product.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>
        ) : null}

        {product.business ? (
          <View style={styles.businessCard}>
            <Pressable
              onPress={() =>
                navigation.navigate('BusinessDetails', { id: product.business.id })
              }
              style={({ pressed }) => [styles.businessRow, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <BusinessLogo business={product.business} size={40} />
              <View style={styles.businessText}>
                <Text style={styles.businessName}>{product.business.name}</Text>
                <Text style={styles.businessHint}>View business</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.faint} />
            </Pressable>
            <Pressable
              onPress={async () => {
                if (!user) { navigation.navigate('Login'); return; }
                if (chatBusy) return;
                setChatBusy(true);
                try {
                  const conversation = await getOrCreateConversation({ businessId: product.business.id, productId: product.id });
                  navigation.navigate('Conversation', { conversationId: conversation.id, title: product.business.name });
                } catch (e) {
                  setError(getApiErrorMessage(e, 'Unable to start chat right now.'));
                } finally {
                  setChatBusy(false);
                }
              }}
              style={({ pressed }) => [styles.chatButton, pressed && styles.pressed, chatBusy && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityLabel="Chat with retailer"
            >
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.onPrimary} />
              <Text style={styles.chatButtonText}>{chatBusy ? 'Opening chat…' : 'Chat with Retailer'}</Text>
            </Pressable>
          </View>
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

      <AddToListModal
        visible={showAddToList}
        onClose={() => setShowAddToList(false)}
        product={product}
        promotionId={hasPromo ? (product.promotions?.[0]?.id ?? null) : null}
        promotionPrice={hasPromo ? product.bestPrice : null}
      />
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
    width: IMAGE_WIDTH,
    height: 280,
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
  businessCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: colors.primary,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: SPACING.lg,
  },
  chatButtonText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '800',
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
  addListBtn: {
    marginTop: SPACING.md,
    backgroundColor: colors.primary,
    borderRadius: RADIUS.md,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addListBtnText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '800',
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
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: SPACING.sm,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 16,
  },
  navBtn: {
    position: 'absolute',
    top: '42%',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLeft: { left: 24 },
  navRight: { right: 24 },
  });
}
