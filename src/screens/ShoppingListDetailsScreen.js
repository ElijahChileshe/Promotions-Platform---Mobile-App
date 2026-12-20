import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { listProducts } from '../api/productApi';
import {
  addShoppingListItem,
  createShoppingList,
  deleteShoppingList,
  duplicateShoppingList,
  getShoppingList,
  removeShoppingListItem,
  updateShoppingList,
  updateShoppingListItem,
} from '../api/shoppingListApi';
import { formatCurrency, formatDate, resolveImageUrl } from '../utils/format';

function statusLabel(status) {
  if (status === 'ready') return 'Ready to Shop';
  if (status === 'completed') return 'Completed';
  return 'Planning';
}

export default function ShoppingListDetailsScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, isGuest } = useAuth();
  const createNew = Boolean(route.params?.createNew);
  const [listId, setListId] = useState(route.params?.id ?? null);

  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(!createNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Create/edit form
  const [name, setName] = useState(createNew ? 'My Shopping List' : '');
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState('planning');
  const [editingMeta, setEditingMeta] = useState(createNew);

  // Add product panel
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [searchError, setSearchError] = useState('');

  const load = useCallback(async (id = listId) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getShoppingList(id);
      setList(data);
      setName(data.name);
      setBudget(data.budgetAmount ?? '');
      setStatus(data.status);
      setError('');
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load shopping list.');
    } finally {
      setLoading(false);
    }
  }, [listId]);

  useEffect(() => { if (listId) load(listId); }, [listId, load]);

  async function handleCreate() {
    if (!name.trim()) { Alert.alert('Name required', 'Please enter a list name.'); return; }
    setSaving(true);
    try {
      const created = await createShoppingList({
        name: name.trim(),
        budgetAmount: budget.trim() === '' ? null : budget.trim(),
        status,
      });
      setList(created);
      setListId(created.id);
      setEditingMeta(false);
      setError('');
      navigation.setParams({ id: created.id, createNew: false, title: created.name });
    } catch (e) {
      Alert.alert('Could not create list', e?.response?.data?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveMeta() {
    if (!listId) return handleCreate();
    if (!name.trim()) { Alert.alert('Name required', 'Please enter a list name.'); return; }
    setSaving(true);
    try {
      const updated = await updateShoppingList(listId, {
        name: name.trim(),
        budgetAmount: budget.trim() === '' ? null : budget.trim(),
        status,
      });
      setList(updated);
      setEditingMeta(false);
      navigation.setParams({ title: updated.name });
    } catch (e) {
      Alert.alert('Could not save list', e?.response?.data?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSearch() {
    setSearching(true);
    setSearchError('');
    try {
      const res = await listProducts({ search: search.trim() || undefined, page: 1, pageSize: 10 });
      setResults(res.products ?? []);
    } catch (e) {
      setSearchError(e?.response?.data?.message || 'Unable to search products.');
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    if (!showAdd) return;
    const t = setTimeout(() => { handleSearch(); }, 350);
    return () => clearTimeout(t);
  }, [search, showAdd]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAddProduct(product, promotion = null) {
    if (!listId) {
      Alert.alert('Save list first', 'Create the list before adding products.');
      return;
    }
    try {
      const updated = await addShoppingListItem(listId, {
        productId: product.id,
        promotionId: promotion?.id ?? null,
        quantity: 1,
      });
      setList(updated);
    } catch (e) {
      Alert.alert('Could not add item', e?.response?.data?.message || 'Please try again.');
    }
  }

  async function changeQty(item, delta) {
    const next = item.quantity + delta;
    if (next < 1) return handleRemoveItem(item);
    try {
      const updated = await updateShoppingListItem(listId, item.id, { quantity: next });
      setList(updated);
    } catch (e) {
      Alert.alert('Could not update quantity', e?.response?.data?.message || 'Please try again.');
    }
  }

  async function togglePurchased(item) {
    try {
      const updated = await updateShoppingListItem(listId, item.id, { isPurchased: !item.isPurchased });
      setList(updated);
    } catch (e) {
      Alert.alert('Could not update item', e?.response?.data?.message || 'Please try again.');
    }
  }

  async function handleRemoveItem(item) {
    try {
      const updated = await removeShoppingListItem(listId, item.id);
      setList(updated);
    } catch (e) {
      Alert.alert('Could not remove item', e?.response?.data?.message || 'Please try again.');
    }
  }

  async function handleDuplicate() {
    if (!listId) return;
    try {
      const copy = await duplicateShoppingList(listId);
      Alert.alert('List duplicated', `"${copy.name}" was created.`, [
        { text: 'Open copy', onPress: () => { setListId(copy.id); navigation.setParams({ id: copy.id, title: copy.name }); } },
        { text: 'Stay here' },
      ]);
    } catch (e) {
      Alert.alert('Could not duplicate list', e?.response?.data?.message || 'Please try again.');
    }
  }

  function handleDelete() {
    if (!listId) return;
    Alert.alert('Delete shopping list?', `"${list?.name ?? 'This list'}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteShoppingList(listId); navigation.goBack(); }
        catch (e) { Alert.alert('Could not delete list', e?.response?.data?.message || 'Please try again.'); }
      } },
    ]);
  }

  if (!user || isGuest) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="cart-outline" title="Sign in required" description="Sign in to create and save shopping lists." actionLabel="Sign in" onAction={() => navigation.navigate('Login')} />
      </View>
    );
  }

  if (loading) return <LoadingIndicator label="Loading list…" />;
  if (error && !list && !createNew) return <View style={styles.screen}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  const items = list?.items ?? [];
  const budgetNum = list?.budgetAmount ? Number(list.budgetAmount) : null;
  const estimated = Number(list?.estimatedTotal ?? 0);
  const overBudget = budgetNum != null && estimated > budgetNum;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{createNew && !listId ? 'Create shopping list' : 'List details'}</Text>
              <Text style={styles.cardHint}>{createNew && !listId ? 'Name your list and set an optional budget.' : 'Plan your shopping and track costs.'}</Text>
            </View>
            {listId && !editingMeta ? (
              <Pressable onPress={() => setEditingMeta(true)} hitSlop={8}><Ionicons name="create-outline" size={20} color={colors.primaryDark} /></Pressable>
            ) : null}
          </View>

          {editingMeta ? (
            <View style={{ gap: SPACING.md }}>
              <View>
                <Text style={styles.label}>List name</Text>
                <TextInput value={name} onChangeText={setName} placeholder="e.g. December Groceries" placeholderTextColor={colors.faint} style={styles.input} />
              </View>
              <View>
                <Text style={styles.label}>Budget (ZMW, optional)</Text>
                <TextInput value={budget} onChangeText={setBudget} placeholder="e.g. 1500" placeholderTextColor={colors.faint} keyboardType="decimal-pad" style={styles.input} />
              </View>
              <View>
                <Text style={styles.label}>Status</Text>
                <View style={styles.chipRow}>
                  {['planning', 'ready', 'completed'].map((s) => (
                    <Pressable key={s} onPress={() => setStatus(s)} style={[styles.chip, status === s && styles.chipActive]}>
                      <Text style={[styles.chipText, status === s && styles.chipTextActive]}>{statusLabel(s)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.rowActions}>
                {listId ? (
                  <Pressable onPress={() => { setEditingMeta(false); setName(list?.name ?? ''); setBudget(list?.budgetAmount ?? ''); setStatus(list?.status ?? 'planning'); }} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>Cancel</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={handleSaveMeta} disabled={saving} style={[styles.primaryBtn, saving && { opacity: 0.6 }]}>
                  <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : (listId ? 'Save changes' : 'Create list')}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={styles.listName}>{list?.name}</Text>
              <Text style={styles.muted}>Status: {statusLabel(list?.status)} · Updated {formatDate(list?.updatedAt)}</Text>
            </View>
          )}
        </View>

        {list ? (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.cardTitle}>Budget & totals</Text>
              <View style={styles.summaryGrid}>
                <SummaryBox label="Estimated total" value={formatCurrency(list.estimatedTotal)} colors={colors} styles={styles} />
                <SummaryBox label="Savings (promos)" value={formatCurrency(list.totalSavings)} colors={colors} styles={styles} tone="good" />
                <SummaryBox label="Items" value={`${list.distinctProducts} products`} colors={colors} styles={styles} />
                <SummaryBox
                  label={budgetNum != null ? (overBudget ? 'Over budget' : 'Budget remaining') : 'Budget'}
                  value={budgetNum != null ? formatCurrency(overBudget ? list.overBudget : list.budgetRemaining) : 'Not set'}
                  colors={colors}
                  styles={styles}
                  tone={overBudget ? 'danger' : undefined}
                />
              </View>
              {budgetNum != null ? (
                <View style={styles.budgetBarWrap}>
                  <View style={styles.budgetBarTrack}>
                    <View style={[styles.budgetBarFill, { width: `${Math.min(100, (estimated / Math.max(budgetNum, 0.01)) * 100)}%`, backgroundColor: overBudget ? colors.danger : colors.primary }]} />
                  </View>
                  <Text style={[styles.budgetHint, overBudget && { color: colors.danger }]}>
                    {overBudget ? `You are ${formatCurrency(list.overBudget)} over your ${formatCurrency(list.budgetAmount)} budget.` : `${formatCurrency(list.budgetRemaining)} remaining of ${formatCurrency(list.budgetAmount)}.`}
                  </Text>
                </View>
              ) : (
                <Text style={styles.muted}>Set a budget to track how much you have left to spend.</Text>
              )}
              {list.purchasedCount > 0 ? (
                <Text style={styles.muted}>Purchased: {list.purchasedCount}/{list.distinctProducts} items · Remaining cost: {formatCurrency(list.remainingTotal)}</Text>
              ) : null}
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Items</Text>
                  <Text style={styles.cardHint}>Adjust quantities or mark items as purchased.</Text>
                </View>
                <Pressable onPress={() => { setShowAdd((v) => !v); if (!showAdd) handleSearch(); }} style={styles.smallPrimaryBtn}>
                  <Ionicons name={showAdd ? 'close' : 'add'} size={16} color={colors.onPrimary} />
                  <Text style={styles.smallPrimaryBtnText}>{showAdd ? 'Close' : 'Add products'}</Text>
                </Pressable>
              </View>

              {showAdd ? (
                <View style={styles.addPanel}>
                  <TextInput value={search} onChangeText={setSearch} placeholder="Search products by name or SKU" placeholderTextColor={colors.faint} style={styles.input} />
                  {searching ? <Text style={styles.muted}>Searching…</Text> : null}
                  {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}
                  {results.map((p) => {
                    const img = resolveImageUrl(p.imageUrl);
                    const promo = p.isOnPromotion ? (p.promotions?.[0] ?? null) : null;
                    return (
                      <View key={p.id} style={styles.resultRow}>
                        {img ? <Image source={{ uri: img }} style={styles.resultImage} /> : <View style={[styles.resultImage, styles.resultImageFallback]}><Ionicons name="cube-outline" size={18} color={colors.faint} /></View>}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultName} numberOfLines={2}>{p.name}</Text>
                          <Text style={styles.resultMeta} numberOfLines={1}>{p.business?.name ?? 'Retailer'} · {p.category}</Text>
                          <Text style={styles.resultPrice}>
                            {p.isOnPromotion ? <Text style={styles.promoPrice}>{formatCurrency(p.bestPrice)} </Text> : null}
                            <Text style={p.isOnPromotion ? styles.strikePrice : styles.normalPrice}>{formatCurrency(p.regularPrice)}</Text>
                          </Text>
                        </View>
                        <View style={{ gap: 6, alignItems: 'flex-end' }}>
                          {p.isOnPromotion && promo ? (
                            <Pressable onPress={() => handleAddProduct(p, promo)} style={styles.addSmallBtn}>
                              <Text style={styles.addSmallBtnText}>Add promo</Text>
                            </Pressable>
                          ) : null}
                          <Pressable onPress={() => handleAddProduct(p, null)} style={[styles.addSmallBtn, styles.addSmallBtnSecondary]}>
                            <Text style={[styles.addSmallBtnText, styles.addSmallBtnTextSecondary]}>{p.isOnPromotion ? 'Add regular' : 'Add'}</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                  {!searching && results.length === 0 ? <Text style={styles.muted}>No products found.</Text> : null}
                </View>
              ) : null}

              {items.length === 0 ? (
                <Text style={styles.muted}>No items yet. Add products to start calculating your total.</Text>
              ) : (
                items.map((item) => {
                  const img = resolveImageUrl(item.product?.imageUrl);
                  return (
                    <View key={item.id} style={[styles.itemRow, item.isPurchased && { opacity: 0.65 }]}>
                      {img ? <Image source={{ uri: img }} style={styles.itemImage} /> : <View style={[styles.itemImage, styles.resultImageFallback]}><Ionicons name="cube-outline" size={18} color={colors.faint} /></View>}
                      <View style={{ flex: 1 }}>
                        <View style={styles.itemTopRow}>
                          <Text style={[styles.itemName, item.isPurchased && { textDecorationLine: 'line-through' }]} numberOfLines={2}>{item.product?.name ?? 'Product'}</Text>
                          <Pressable onPress={() => handleRemoveItem(item)} hitSlop={8}><Ionicons name="close-circle" size={20} color={colors.faint} /></Pressable>
                        </View>
                        <Text style={styles.itemMeta} numberOfLines={1}>{item.product?.business?.name ?? 'Retailer'}{item.product?.category ? ` · ${item.product.category}` : ''}</Text>
                        <View style={styles.priceLine}>
                          <Text style={styles.itemPrice}>{formatCurrency(item.currentUnitPrice)}</Text>
                          {Number(item.regularPrice) > Number(item.currentUnitPrice) ? <Text style={styles.strikePrice}>{formatCurrency(item.regularPrice)}</Text> : null}
                          {item.priceSource === 'PROMOTION' ? <Text style={styles.promoTag}>Promo</Text> : null}
                        </View>
                        {item.promotionExpired ? <Text style={styles.warnText}>Promotion no longer active. Showing regular/current price.</Text> : null}
                        {item.priceChanged && !item.promotionExpired ? <Text style={styles.warnText}>Price changed since you added it (was {formatCurrency(item.unitPriceSnapshot)}).</Text> : null}
                        {!item.isAvailable ? <Text style={styles.warnText}>This product is currently unavailable.</Text> : null}

                        <View style={styles.itemBottomRow}>
                          <View style={styles.qtyWrap}>
                            <Pressable onPress={() => changeQty(item, -1)} style={styles.qtyBtn} accessibilityLabel="Decrease quantity"><Ionicons name="remove" size={16} color={colors.text} /></Pressable>
                            <Text style={styles.qtyText}>{item.quantity}</Text>
                            <Pressable onPress={() => changeQty(item, 1)} style={styles.qtyBtn} accessibilityLabel="Increase quantity"><Ionicons name="add" size={16} color={colors.text} /></Pressable>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.subtotalLabel}>Subtotal</Text>
                            <Text style={styles.subtotalValue}>{formatCurrency(item.subtotal)}</Text>
                          </View>
                        </View>

                        <Pressable onPress={() => togglePurchased(item)} style={styles.purchasedToggle}>
                          <Ionicons name={item.isPurchased ? 'checkbox' : 'square-outline'} size={18} color={item.isPurchased ? colors.primary : colors.faint} />
                          <Text style={styles.purchasedText}>{item.isPurchased ? 'Purchased' : 'Mark as purchased'}</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}

              {items.length > 0 ? (
                <View style={styles.itemsTotalRow}>
                  <Text style={styles.itemsTotalLabel}>Total ({list.distinctProducts} products)</Text>
                  <Text style={styles.itemsTotalValue}>{formatCurrency(list.estimatedTotal)}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Manage list</Text>
              <View style={styles.manageRow}>
                <Pressable onPress={handleDuplicate} style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Duplicate</Text></Pressable>
                <Pressable onPress={handleDelete} style={styles.dangerBtn}><Text style={styles.dangerBtnText}>Delete list</Text></Pressable>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SummaryBox({ label, value, styles, tone }) {
  return (
    <View style={styles.summaryBox}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, tone === 'danger' && styles.summaryDanger, tone === 'good' && styles.summaryGood]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xl * 2 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
    summaryCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
    cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.md, alignItems: 'flex-start' },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    cardHint: { fontSize: 12, color: colors.muted, marginTop: 3 },
    label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 12, fontSize: 14, color: colors.text },
    rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: SPACING.sm, marginTop: 4 },
    primaryBtn: { backgroundColor: colors.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: 12 },
    primaryBtnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 14 },
    secondaryBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: 12, backgroundColor: colors.card },
    secondaryBtnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
    dangerBtn: { borderWidth: 1, borderColor: '#FECACA', borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: 12, backgroundColor: colors.dangerSoft },
    dangerBtnText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
    listName: { fontSize: 20, fontWeight: '900', color: colors.text },
    muted: { fontSize: 13, color: colors.muted, lineHeight: 19 },
    errorText: { fontSize: 13, color: colors.danger },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt },
    chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    chipText: { fontSize: 12, fontWeight: '700', color: colors.muted },
    chipTextActive: { color: colors.primaryDark },
    summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    summaryBox: { width: '48%', backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md, padding: SPACING.md, gap: 4 },
    summaryLabel: { fontSize: 11, color: colors.muted, fontWeight: '700', textTransform: 'uppercase' },
    summaryValue: { fontSize: 16, fontWeight: '900', color: colors.text },
    summaryDanger: { color: colors.danger },
    summaryGood: { color: colors.primaryDark },
    budgetBarWrap: { gap: 6 },
    budgetBarTrack: { height: 8, borderRadius: 999, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
    budgetBarFill: { height: '100%', borderRadius: 999 },
    budgetHint: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    smallPrimaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 9 },
    smallPrimaryBtnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 12 },
    addPanel: { gap: SPACING.sm, padding: SPACING.md, backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md },
    resultRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center', paddingVertical: SPACING.sm, borderTopWidth: 1, borderTopColor: colors.border },
    resultImage: { width: 52, height: 52, borderRadius: 10, backgroundColor: colors.card },
    resultImageFallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
    resultName: { fontSize: 13, fontWeight: '700', color: colors.text },
    resultMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    resultPrice: { fontSize: 12, marginTop: 4 },
    normalPrice: { fontWeight: '800', color: colors.text },
    promoPrice: { fontWeight: '800', color: colors.primaryDark },
    strikePrice: { fontSize: 12, color: colors.faint, textDecorationLine: 'line-through' },
    addSmallBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
    addSmallBtnSecondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    addSmallBtnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 11 },
    addSmallBtnTextSecondary: { color: colors.text },
    itemRow: { flexDirection: 'row', gap: SPACING.md, paddingVertical: SPACING.md, borderTopWidth: 1, borderTopColor: colors.border },
    itemImage: { width: 64, height: 64, borderRadius: 12, backgroundColor: colors.surfaceAlt },
    itemTopRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    itemName: { fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 },
    itemMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
    priceLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' },
    itemPrice: { fontSize: 14, fontWeight: '800', color: colors.text },
    promoTag: { fontSize: 10, fontWeight: '800', color: colors.primaryDark, backgroundColor: colors.primarySoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
    warnText: { fontSize: 11, color: colors.amber, marginTop: 4, lineHeight: 16 },
    itemBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.md, gap: SPACING.md },
    qtyWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md, padding: 4 },
    qtyBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    qtyText: { minWidth: 20, textAlign: 'center', fontSize: 14, fontWeight: '800', color: colors.text },
    subtotalLabel: { fontSize: 11, color: colors.muted },
    subtotalValue: { fontSize: 15, fontWeight: '900', color: colors.text },
    purchasedToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.sm },
    purchasedText: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    manageRow: { flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' },
    itemsTotalRow: { marginTop: SPACING.sm, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemsTotalLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
    itemsTotalValue: { fontSize: 20, fontWeight: '900', color: colors.primaryDark },
  });
}
