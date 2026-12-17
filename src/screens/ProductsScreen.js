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
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import ProductCard from '../components/ProductCard';
import SearchBar from '../components/SearchBar';
import { getCategories } from '../api/categoryApi';
import { listProducts } from '../api/productApi';
import { getApiErrorMessage } from '../api/apiClient';
import { getOrCreateConversation } from '../api/messagingApi';
import { useAuth } from '../context/AuthContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'priceAsc', label: 'Price: low to high' },
  { value: 'priceDesc', label: 'Price: high to low' },
];

export default function ProductsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();
  const [chatBusyId, setChatBusyId] = useState(null);

  async function handleMessage(product) {
    if (!user) { navigation.navigate('Login'); return; }
    const businessId = product.business?.id;
    if (!businessId || chatBusyId) return;
    setChatBusyId(product.id);
    try {
      const conversation = await getOrCreateConversation({ businessId, productId: product.id });
      navigation.navigate('Conversation', { conversationId: conversation.id, title: product.business?.name ?? 'Conversation' });
    } catch (e) {
      // keep it simple; user can retry from product details
      console.warn('Chat open failed', e?.message || e);
    } finally {
      setChatBusyId(null);
    }
  }
  const { width: windowWidth } = useWindowDimensions();
  const columns = windowWidth < 340 ? 1 : 2;
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput, 350);
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [visibility, setVisibility] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  useEffect(() => {
    let active = true;
    getCategories()
      .then((items) => {
        if (active) setCategories(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchPage = useCallback(
    (targetPage) =>
      listProducts({
        search: search || undefined,
        category: category || undefined,
        sort,
        visibility: visibility || undefined,
        page: targetPage,
        pageSize: PAGE_SIZE,
      }),
    [search, category, sort, visibility],
  );

  const filterKey = [search, category, sort, visibility].join('|');

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      setError('');

      try {
        const result = await fetchPage(1);
        if (active) {
          setProducts(result.products);
          setPage(1);
          setTotalPages(result.pagination.totalPages);
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load products right now. Please try again.',
            ),
          );
          setProducts([]);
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
      setProducts((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...result.products.filter((item) => !seen.has(item.id)),
        ];
      });
      setPage(nextPage);
      setTotalPages(result.pagination.totalPages);
    } catch (requestError) {
      setLoadMoreError(
        getApiErrorMessage(
          requestError,
          'Unable to load more products. Please try again.',
        ),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'All categories' },
      ...categories.map((item) => ({ value: item.name, label: item.name })),
    ],
    [categories],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Products</Text>
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search products…"
        />

        <FlatList keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categoryOptions}
          keyExtractor={(item) => item.value || 'all'}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const active = category === item.value;
            return (
              <Pressable
                onPress={() => setCategory(item.value)}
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

        <FlatList keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          data={SORT_OPTIONS}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const active = sort === item.value;
            return (
              <Pressable
                onPress={() => setSort(item.value)}
                style={[styles.chip, styles.sortChip, active && styles.chipActive]}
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

        <FlatList keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { value: '', label: 'All products' },
            { value: 'featured', label: 'Featured' },
            { value: 'new_arrival', label: 'New arrivals' },
            { value: 'regular', label: 'Regular' },
          ]}
          keyExtractor={(item) => item.value || 'all-vis'}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const active = visibility === item.value;
            return (
              <Pressable
                onPress={() => setVisibility(item.value)}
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

      {isLoading ? (
        <LoadingIndicator label="Loading products…" />
      ) : error ? (
        <ErrorMessage
          message={error}
          onRetry={() => setSearchInput(`${searchInput} `)}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          message="Try a different search term or category."
        />
      ) : (
        <FlatList keyboardShouldPersistTaps="handled"
          key={`products-grid-${columns}`}
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={columns}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductCard
                product={item}
                onPress={() =>
                  navigation.navigate('ProductDetails', { id: item.id })
                }
              />
            </View>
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
                  <Text style={styles.loadMoreText}>Load more products</Text>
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
  header: {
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
  sortChip: {
    backgroundColor: colors.background,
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
  grid: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  gridRow: {
    gap: SPACING.md,
  },
  gridItem: {
    flex: 1,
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
  });
}
