import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import PromotionCard from '../components/PromotionCard';
import SearchBar from '../components/SearchBar';
import { getBranches, getCategories } from '../api/categoryApi';
import { listBusinesses } from '../api/businessApi';
import { listPromotions } from '../api/promotionApi';
import { getApiErrorMessage } from '../api/apiClient';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'endingSoon', label: 'Ending soon' },
  { value: 'discount', label: 'Biggest discount' },
];

function FilterChips({ label, options, selected, onSelect }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  if (options.length === 0) {
    return null;
  }

  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <FlatList keyboardShouldPersistTaps="handled"
        horizontal
        showsHorizontalScrollIndicator={false}
        data={options}
        keyExtractor={(item) => item.value}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item }) => {
          const active = selected === item.value;
          return (
            <Pressable
              onPress={() => onSelect(item.value)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export default function ExploreScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [searchInput, setSearchInput] = useState(route.params?.query ?? '');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [category, setCategory] = useState(route.params?.category ?? '');
  const [city, setCity] = useState('');
  const [businessId, setBusinessId] = useState('');
  const [sort, setSort] = useState(route.params?.sort ?? 'newest');

  const [promotions, setPromotions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [businessOptions, setBusinessOptions] = useState([]);
  const [matchedBusinesses, setMatchedBusinesses] = useState([]);

  // React to searches/categories handed over from Home.
  useEffect(() => {
    if (route.params?.query !== undefined) {
      setSearchInput(route.params.query);
    }
    if (route.params?.category !== undefined) {
      setCategory(route.params.category);
    }
    if (route.params?.sort !== undefined) {
      setSort(route.params.sort);
    }
  }, [route.params?.query, route.params?.category, route.params?.sort]);

  useEffect(() => {
    let active = true;

    (async () => {
      const results = await Promise.allSettled([
        getCategories(),
        getBranches({ pageSize: 50, page: 1 }),
        listBusinesses({ pageSize: 50, page: 1, sort: 'name' }),
      ]);

      if (!active) return;

      if (results[0].status === 'fulfilled') {
        setCategories(results[0].value);
      }
      if (results[1].status === 'fulfilled') {
        setCities(results[1].value.cities ?? []);
      }
      if (results[2].status === 'fulfilled') {
        setBusinessOptions(results[2].value.businesses);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!debouncedSearch) {
      setMatchedBusinesses([]);
      return () => { active = false; };
    }
    (async () => {
      try {
        const result = await listBusinesses({ search: debouncedSearch, page: 1, pageSize: 5, sort: 'name' });
        if (active) setMatchedBusinesses(result.businesses ?? []);
      } catch {
        if (active) setMatchedBusinesses([]);
      }
    })();
    return () => { active = false; };
  }, [debouncedSearch]);

  const fetchPage = useCallback(
    async (targetPage) => {
      return listPromotions({
        search: debouncedSearch || undefined,
        category: category || undefined,
        city: city || undefined,
        businessId: businessId || undefined,
        sort,
        page: targetPage,
        pageSize: PAGE_SIZE,
      });
    },
    [debouncedSearch, category, city, businessId, sort],
  );

  const filterKey = useMemo(
    () => [debouncedSearch, category, city, businessId, sort].join('|'),
    [debouncedSearch, category, city, businessId, sort],
  );

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      setError('');

      try {
        const result = await fetchPage(1);
        if (active) {
          setPromotions(result.promotions);
          setPage(1);
          setTotalPages(result.pagination.totalPages);
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load promotions right now. Please try again.',
            ),
          );
          setPromotions([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
    // filterKey captures every filter dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  async function handleLoadMore() {
    if (isLoading || isLoadingMore || page >= totalPages) {
      return;
    }

    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const nextPage = page + 1;
      const result = await fetchPage(nextPage);
      setPromotions((current) => {
        const seen = new Set(current.map((item) => item.id));
        const fresh = result.promotions.filter((item) => !seen.has(item.id));
        return [...current, ...fresh];
      });
      setPage(nextPage);
      setTotalPages(result.pagination.totalPages);
    } catch (requestError) {
      setLoadMoreError(
        getApiErrorMessage(
          requestError,
          'Unable to load more promotions. Please try again.',
        ),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  function retryInitial() {
    setPage(1);
    // filterKey unchanged: force by toggling through fetchPage directly.
    setIsLoading(true);
    setError('');
    fetchPage(1)
      .then((result) => {
        setPromotions(result.promotions);
        setTotalPages(result.pagination.totalPages);
      })
      .catch((requestError) => {
        setError(
          getApiErrorMessage(
            requestError,
            'Unable to load promotions right now. Please try again.',
          ),
        );
      })
      .finally(() => setIsLoading(false));
  }

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'All categories' },
      ...categories.map((item) => ({ value: item.name, label: item.name })),
    ],
    [categories],
  );

  const cityOptions = useMemo(
    () => [
      { value: '', label: 'All towns' },
      ...cities.map((name) => ({ value: name, label: name })),
    ],
    [cities],
  );

  const businessFilterOptions = useMemo(
    () => [
      { value: '', label: 'All businesses' },
      ...businessOptions.map((business) => ({
        value: business.id,
        label: business.name,
      })),
    ],
    [businessOptions],
  );

  const hasFilters = Boolean(
    debouncedSearch || category || city || businessId || sort !== 'newest',
  );

  function clearFilters() {
    setSearchInput('');
    setCategory('');
    setCity('');
    setBusinessId('');
    setSort('newest');
  }

  return (
    <View style={styles.screen}>
      <View style={styles.filters}>
        <Text style={styles.title}>Explore promotions</Text>
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search promotions or business name…"
        />

        <FilterChips
          label="Category"
          options={categoryOptions}
          selected={category}
          onSelect={setCategory}
        />
        <FilterChips
          label="Town"
          options={cityOptions}
          selected={city}
          onSelect={setCity}
        />
        <FilterChips
          label="Business"
          options={businessFilterOptions}
          selected={businessId}
          onSelect={setBusinessId}
        />
        <FilterChips
          label="Sort by"
          options={SORT_OPTIONS}
          selected={sort}
          onSelect={setSort}
        />

        {hasFilters && (
          <Pressable onPress={clearFilters} accessibilityRole="button">
            <Text style={styles.clearText}>Clear all filters</Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <LoadingIndicator label="Loading promotions…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={retryInitial} />
      ) : promotions.length === 0 && matchedBusinesses.length === 0 ? (
        <EmptyState
          title="No results match your filters"
          message="Try a different search term, business name, category, or town."
        />
      ) : (
        <FlatList keyboardShouldPersistTaps="handled"
          data={promotions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            matchedBusinesses.length > 0 ? (
              <View style={styles.matchSection}>
                <Text style={styles.matchTitle}>Businesses</Text>
                {matchedBusinesses.map((business) => (
                  <Pressable
                    key={business.id}
                    onPress={() => navigation.navigate('BusinessDetails', { id: business.id })}
                    style={({ pressed }) => [styles.businessMatch, pressed && { opacity: 0.85 }]}
                    accessibilityRole="button"
                  >
                    <View style={styles.businessMatchAvatar}>
                      <Text style={styles.businessMatchAvatarText}>{(business.name || '?').charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.businessMatchName} numberOfLines={1}>{business.name}</Text>
                      <Text style={styles.businessMatchMeta} numberOfLines={1}>
                        {(business.cities ?? []).join(' · ') || 'Zambia'} · {business.promotionCount} active promotion{business.promotionCount === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.faint} />
                  </Pressable>
                ))}
                {promotions.length > 0 ? <Text style={styles.matchTitle}>Promotions</Text> : null}
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <PromotionCard
              promotion={item}
              onPress={() =>
                navigation.navigate('PromotionDetails', { id: item.id })
              }
            />
          )}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            <>
              {isLoadingMore ? (
                <View style={styles.footer}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.footerText}>Loading more…</Text>
                </View>
              ) : null}
              {loadMoreError ? (
                <ErrorMessage message={loadMoreError} onRetry={handleLoadMore} />
              ) : null}
              {!isLoadingMore && page < totalPages ? (
                <Pressable onPress={handleLoadMore} style={styles.loadMore}>
                  <Ionicons name="chevron-down" size={16} color={colors.primaryDark} />
                  <Text style={styles.loadMoreText}>Load more promotions</Text>
                </Pressable>
              ) : null}
            </>
          }
        />
      )}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filters: {
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  filterGroup: {
    gap: SPACING.xs,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: {
    gap: SPACING.sm,
    paddingRight: SPACING.lg,
  },
  chip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  list: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
  },
  footerText: {
    color: colors.muted,
    fontSize: 13,
  },
  loadMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
  },
  loadMoreText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 14,
  },
  matchSection: {
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  matchTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: SPACING.xs,
  },
  businessMatch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  businessMatchAvatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessMatchAvatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  businessMatchName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  businessMatchMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  });
}
