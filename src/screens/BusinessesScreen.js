import React, { useEffect, useMemo, useState } from 'react';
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

import { SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import BusinessCard from '../components/BusinessCard';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import SearchBar from '../components/SearchBar';
import { listBusinesses } from '../api/businessApi';
import { getCategories, getBranches } from '../api/categoryApi';
import { getApiErrorMessage } from '../api/apiClient';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const PAGE_SIZE = 10;
const SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'promotions', label: 'Most promotions' },
  { value: 'newest', label: 'Newest' },
];

export default function BusinessesScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput, 350);
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('name');
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const results = await Promise.allSettled([
        getCategories(),
        getBranches({ pageSize: 50, page: 1 }),
      ]);
      if (!active) return;
      if (results[0].status === 'fulfilled') setCategories(results[0].value);
      if (results[1].status === 'fulfilled') setCities(results[1].value.cities ?? []);
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      setError('');

      try {
        const result = await listBusinesses({
          search: search || undefined,
          category: category || undefined,
          city: city || undefined,
          sort,
          page: 1,
          pageSize: PAGE_SIZE,
        });
        if (active) {
          setBusinesses(result.businesses);
          setPage(1);
          setTotalPages(result.pagination.totalPages);
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load businesses right now. Please try again.',
            ),
          );
          setBusinesses([]);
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
  }, [search, category, city, sort]);

  async function handleLoadMore() {
    if (isLoading || isLoadingMore || page >= totalPages) {
      return;
    }

    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const nextPage = page + 1;
      const result = await listBusinesses({
        search: search || undefined,
        category: category || undefined,
        city: city || undefined,
        sort,
        page: nextPage,
        pageSize: PAGE_SIZE,
      });
      setBusinesses((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...result.businesses.filter((item) => !seen.has(item.id)),
        ];
      });
      setPage(nextPage);
      setTotalPages(result.pagination.totalPages);
    } catch (requestError) {
      setLoadMoreError(
        getApiErrorMessage(
          requestError,
          'Unable to load more businesses. Please try again.',
        ),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Businesses</Text>
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search businesses…"
        />

        <FlatList keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ name: 'All categories' }, ...categories]}
          keyExtractor={(item) => item.name}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const value = item.name === 'All categories' ? '' : item.name;
            const active = category === value;
            return (
              <Pressable onPress={() => setCategory(value)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button">
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.name}</Text>
              </Pressable>
            );
          }}
        />

        <FlatList keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['', ...cities]}
          keyExtractor={(item) => item || 'all-cities'}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const active = city === item;
            return (
              <Pressable onPress={() => setCity(item)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button">
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item || 'All locations'}</Text>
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
              <Pressable onPress={() => setSort(item.value)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button">
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {isLoading ? (
        <LoadingIndicator label="Loading businesses…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => setSearchInput(searchInput)} />
      ) : businesses.length === 0 ? (
        <EmptyState
          title="No businesses found"
          message="Try a different search term."
        />
      ) : (
        <FlatList keyboardShouldPersistTaps="handled"
          data={businesses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <BusinessCard
              business={item}
              onPress={() =>
                navigation.navigate('BusinessDetails', { id: item.id })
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
                  <Text style={styles.loadMoreText}>Load more businesses</Text>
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
  chipRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
  chipTextActive: {
    color: colors.primaryDark,
  },
  });
}
