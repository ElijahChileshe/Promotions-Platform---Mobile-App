import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import BusinessCard from '../components/BusinessCard';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import Logo from '../components/Logo';
import PromotionCard from '../components/PromotionCard';
import SearchBar from '../components/SearchBar';
import { getCategories } from '../api/categoryApi';
import { listBusinesses } from '../api/businessApi';
import { listPromotions } from '../api/promotionApi';
import { getApiErrorMessage } from '../api/apiClient';
import { getCustomerFeed, getPublicFeed } from '../api/feedApi';

function SectionHeader({ title, actionLabel, onAction }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <View style={styles.sectionBar} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {actionLabel ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { unreadCount } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const carouselCardWidth = Math.min(280, Math.max(220, windowWidth * 0.78));
  const styles = createStyles(colors);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [feedItems, setFeedItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const results = await Promise.allSettled([
      listPromotions({ sort: 'endingSoon', page: 1, pageSize: 8 }),
      listPromotions({ sort: 'newest', page: 1, pageSize: 5 }),
      listBusinesses({ sort: 'promotions', page: 1, pageSize: 5 }),
      getCategories(),
      (async () => {
        try { return await getCustomerFeed(12); } catch { return await getPublicFeed(12); }
      })(),
    ]);

    const [featuredResult, latestResult, businessesResult, categoriesResult, feedResult] = results;

    if (featuredResult.status === 'fulfilled') {
      setFeatured(featuredResult.value.promotions);
    }
    if (latestResult.status === 'fulfilled') {
      setLatest(latestResult.value.promotions);
    }
    if (businessesResult.status === 'fulfilled') {
      setBusinesses(businessesResult.value.businesses);
    }
    if (categoriesResult.status === 'fulfilled') {
      setCategories(categoriesResult.value);
    }
    if (feedResult && feedResult.status === 'fulfilled') {
      setFeedItems(feedResult.value ?? []);
    }

    const firstFailure = results.find((result) => result.status === 'rejected');
    if (firstFailure) {
      setError(
        getApiErrorMessage(
          firstFailure.reason,
          'Unable to load promotions right now. Please try again.',
        ),
      );
    } else {
      setError('');
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      await load();
      if (active) {
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [load]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  if (isLoading) {
    return <LoadingIndicator label="Loading promotions…" />;
  }

  const hasAnyData =
    featured.length > 0 || latest.length > 0 || businesses.length > 0;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerLogo}>
          <Logo />
        </View>
        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          style={({ pressed }) => [
            styles.themeToggle,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="View notifications"
        >
          <Ionicons
            name="notifications-outline"
            size={20}
            color={colors.primaryDark}
          />
          {unreadCount > 0 ? (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>{unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          onPress={toggleTheme}
          style={({ pressed }) => [
            styles.themeToggle,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={20}
            color={colors.primaryDark}
          />
        </Pressable>
      </View>

      <SearchBar
        placeholder="Search promotions, products, shops…"
        onSearch={(text) => navigation.navigate('Explore', { query: text })}
      />

      {error ? (
        <ErrorMessage
          message={error}
          onRetry={() => {
            setIsLoading(true);
            load().finally(() => setIsLoading(false));
          }}
        />
      ) : null}

      {!hasAnyData && !error ? (
        <EmptyState
          title="No promotions available yet"
          message="Check back soon — retailers publish new deals regularly."
        />
      ) : null}

      {categories.length > 0 ? (
        <View>
          <SectionHeader title="Categories" />
          <FlatList keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories}
            keyExtractor={(item) => item.name}
            contentContainerStyle={styles.chipRow}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => navigation.navigate('Explore', { category: item.name })}
                style={({ pressed }) => [
                  styles.categoryChip,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.categoryChipText}>{item.name}</Text>
              </Pressable>
            )}
          />
        </View>
      ) : null}

      {featured.length > 0 ? (
        <View>
          <SectionHeader
            title="Featured — ending soon"
            actionLabel="See all"
            onAction={() => navigation.navigate('Explore', { sort: 'endingSoon' })}
          />
          <FlatList keyboardShouldPersistTaps="handled"
            horizontal
            showsHorizontalScrollIndicator={false}
            data={featured}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <PromotionCard
                promotion={item}
                style={[styles.carouselCard, { width: carouselCardWidth }]}
                onPress={() =>
                  navigation.navigate('PromotionDetails', { id: item.id })
                }
              />
            )}
          />
        </View>
      ) : null}

      {businesses.length > 0 ? (
        <View>
          <SectionHeader
            title="Popular businesses"
            actionLabel="See all"
            onAction={() => navigation.navigate('Businesses')}
          />
          <View style={styles.stack}>
            {businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                onPress={() =>
                  navigation.navigate('BusinessDetails', { id: business.id })
                }
              />
            ))}
          </View>
        </View>
      ) : null}

      {feedItems.length > 0 ? (
        <View>
          <SectionHeader title="Latest updates" />
          <View style={styles.stack}>
            {feedItems.slice(0, 6).map((item) => {
              if (item.type === 'announcement') {
                return (
                  <Pressable key={`a-${item.id}`} onPress={() => item.announcement?.business?.id && navigation.navigate('BusinessDetails', { id: item.announcement.business.id })} style={({ pressed }) => [styles.feedCard, pressed && { opacity: 0.85 }]}>
                    <Text style={styles.feedType}>Announcement</Text>
                    <Text style={styles.feedTitle}>{item.announcement?.title}</Text>
                    <Text style={styles.feedMeta}>{item.announcement?.business?.name ?? ''}</Text>
                  </Pressable>
                );
              }
              if (item.type === 'product') {
                return (
                  <Pressable key={`p-${item.id}`} onPress={() => navigation.navigate('ProductDetails', { id: item.product.id })} style={({ pressed }) => [styles.feedCard, pressed && { opacity: 0.85 }]}>
                    <Text style={styles.feedType}>New product</Text>
                    <Text style={styles.feedTitle}>{item.product?.name}</Text>
                    <Text style={styles.feedMeta}>{item.product?.business?.name ?? ''}</Text>
                  </Pressable>
                );
              }
              if (item.type === 'promotion') {
                return (
                  <PromotionCard key={`promo-${item.id}`} promotion={item.promotion} onPress={() => navigation.navigate('PromotionDetails', { id: item.promotion.id })} />
                );
              }
              return null;
            })}
          </View>
        </View>
      ) : null}

      {latest.length > 0 ? (
        <View>
          <SectionHeader
            title="Latest promotions"
            actionLabel="See all"
            onAction={() => navigation.navigate('Explore')}
          />
          <View style={styles.stack}>
            {latest.map((promotion) => (
              <PromotionCard
                key={promotion.id}
                promotion={promotion}
                onPress={() =>
                  navigation.navigate('PromotionDetails', { id: promotion.id })
                }
              />
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
    gap: SPACING.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  headerLogo: {
    flex: 1,
  },
  themeToggle: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sectionBar: {
    width: 4,
    height: 20,
    borderRadius: RADIUS.pill,
    backgroundColor: colors.primary,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  sectionAction: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  chipRow: {
    gap: SPACING.sm,
    paddingRight: SPACING.lg,
  },
  categoryChip: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  categoryChipText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 13,
  },
  pressed: {
    opacity: 0.75,
  },
  carousel: {
    gap: SPACING.md,
    paddingRight: SPACING.lg,
  },
  carouselCard: {
    width: 260,
  },
  stack: {
    gap: SPACING.md,
  },
  feedCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: 6,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  feedType: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  feedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  feedMeta: {
    fontSize: 12,
    color: colors.muted,
  },
  });
}
