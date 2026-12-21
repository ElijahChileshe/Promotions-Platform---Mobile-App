import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { deleteShoppingList, listShoppingLists } from '../api/shoppingListApi';
import { formatCurrency, formatDate } from '../utils/format';

function statusLabel(status) {
  if (status === 'ready') return 'Ready to Shop';
  if (status === 'completed') return 'Completed';
  return 'Planning';
}

function statusTone(status, colors) {
  if (status === 'ready') return { bg: colors.primarySoft, fg: colors.primaryDark };
  if (status === 'completed') return { bg: colors.surfaceAlt, fg: colors.muted };
  return { bg: colors.amberSoft, fg: colors.amber };
}

export default function ShoppingListsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, isGuest } = useAuth();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!user || isGuest) {
      setLists([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const items = await listShoppingLists();
      setLists(items);
      setError('');
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load shopping lists.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, isGuest]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function confirmDelete(item) {
    Alert.alert('Delete shopping list?', `"${item.name}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteShoppingList(item.id);
            setLists((current) => current.filter((l) => l.id !== item.id));
          } catch (e) {
            Alert.alert('Could not delete list', e?.response?.data?.message || 'Please try again.');
          }
        },
      },
    ]);
  }

  if (!user || isGuest) {
    return (
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Shopping Lists</Text>
          <Text style={styles.subtitle}>Plan your shopping and track your budget.</Text>
        </View>
        <EmptyState
          icon="cart-outline"
          title="Sign in to use shopping lists"
          description="Create lists, estimate totals, and save them for later."
          actionLabel="Sign in"
          onAction={() => navigation.navigate('Login')}
        />
      </View>
    );
  }

  if (loading && !refreshing) return <LoadingIndicator label="Loading shopping lists…" />;

  return (
    <View style={styles.screen}>
      <FlatList
        data={lists}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Shopping Lists</Text>
                <Text style={styles.subtitle}>Plan purchases, estimate totals, and stay within budget.</Text>
              </View>
              <Pressable
                onPress={() => navigation.navigate('ShoppingListDetails', { createNew: true })}
                style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel="Create shopping list"
              >
                <Ionicons name="add" size={22} color={colors.onPrimary} />
              </Pressable>
            </View>
            {error ? <ErrorMessage message={error} onRetry={() => load()} /> : null}
          </View>
        }
        ListEmptyComponent={
          !error ? (
            <EmptyState
              icon="cart-outline"
              title="No shopping lists yet"
              description="Create a list to plan your shopping or budget future expenses."
              actionLabel="Create a list"
              onAction={() => navigation.navigate('ShoppingListDetails', { createNew: true })}
            />
          ) : null
        }
        renderItem={({ item }) => {
          const tone = statusTone(item.status, colors);
          return (
            <Pressable
              onPress={() => navigation.navigate('ShoppingListDetails', { id: item.id })}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
              accessibilityRole="button"
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.cardMeta}>
                    {item.distinctProducts} {item.distinctProducts === 1 ? 'product' : 'products'} · {item.itemCount} {item.itemCount === 1 ? 'item' : 'items'}
                    {item.itemsOnPromotion > 0 ? ` · ${item.itemsOnPromotion} on promo` : ''}
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.badgeText, { color: tone.fg }]}>{statusLabel(item.status)}</Text>
                </View>
              </View>

              <View style={styles.totalRow}>
                <View>
                  <Text style={styles.totalLabel}>Estimated total</Text>
                  <Text style={styles.totalValue}>{formatCurrency(item.estimatedTotal)}</Text>
                  {Number(item.totalSavings) > 0 ? <Text style={styles.savingsText}>Save {formatCurrency(item.totalSavings)}</Text> : null}
                </View>
                {item.budgetAmount ? (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.totalLabel}>Budget</Text>
                    <Text style={[styles.budgetValue, item.isOverBudget && { color: colors.danger }]}>{formatCurrency(item.budgetAmount)}</Text>
                  </View>
                ) : null}
              </View>

              {item.budgetAmount ? (
                <View style={styles.budgetBarWrap}>
                  <View style={styles.budgetBarTrack}>
                    <View style={[styles.budgetBarFill, { width: `${Math.min(100, (Number(item.estimatedTotal) / Math.max(Number(item.budgetAmount), 0.01)) * 100)}%`, backgroundColor: item.isOverBudget ? colors.danger : colors.primary }]} />
                  </View>
                  <Text style={[styles.budgetHint, item.isOverBudget && { color: colors.danger }]}>
                    {item.isOverBudget ? `${formatCurrency(item.overBudget)} over budget` : `${formatCurrency(item.budgetRemaining)} remaining`}
                  </Text>
                </View>
              ) : null}

              <View style={styles.cardFooter}>
                <Text style={styles.updated}>Updated {formatDate(item.updatedAt)}</Text>
                <Pressable onPress={() => confirmDelete(item)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${item.name}`}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    header: { gap: SPACING.sm, marginBottom: SPACING.sm },
    headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
    title: { fontSize: 26, fontWeight: '900', color: colors.text },
    subtitle: { fontSize: 14, color: colors.muted, lineHeight: 20, marginTop: 4 },
    addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
    cardTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
    cardMeta: { fontSize: 13, color: colors.muted, marginTop: 4 },
    badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill },
    badgeText: { fontSize: 11, fontWeight: '800' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: SPACING.md },
    totalLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    totalValue: { fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 2 },
    budgetValue: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 2 },
    budgetBarWrap: { gap: 6 },
    budgetBarTrack: { height: 8, borderRadius: 999, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
    budgetBarFill: { height: '100%', borderRadius: 999 },
    budgetHint: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  savingsText: { fontSize: 12, color: colors.primaryDark, fontWeight: '700', marginTop: 2 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    updated: { fontSize: 12, color: colors.faint },
  });
}
