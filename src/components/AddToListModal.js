import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { addShoppingListItem, createShoppingList, listShoppingLists } from '../api/shoppingListApi';
import { formatCurrency } from '../utils/format';

export default function AddToListModal({ visible, onClose, product, promotionId = null, promotionPrice = null }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('My Shopping List');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const data = await listShoppingLists();
        if (active) setLists(data);
      } catch (e) {
        if (active) Alert.alert('Could not load lists', e?.response?.data?.message || 'Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [visible]);

  async function addToList(listId) {
    if (!product?.id) return;
    setBusyId(listId);
    try {
      await addShoppingListItem(listId, { productId: product.id, promotionId, quantity: 1 });
      Alert.alert('Added to list', `${product.name} was added to your shopping list.`);
      onClose?.();
    } catch (e) {
      Alert.alert('Could not add item', e?.response?.data?.message || 'Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function createAndAdd() {
    if (!newName.trim()) { Alert.alert('Name required', 'Enter a name for the new list.'); return; }
    setCreating(true);
    try {
      const list = await createShoppingList({ name: newName.trim() });
      await addShoppingListItem(list.id, { productId: product.id, promotionId, quantity: 1 });
      Alert.alert('List created', `"${list.name}" was created and ${product.name} was added.`);
      setNewName('');
      onClose?.();
    } catch (e) {
      Alert.alert('Could not create list', e?.response?.data?.message || 'Please try again.');
    } finally {
      setCreating(false);
    }
  }

  const price = promotionPrice ?? product?.bestPrice ?? product?.regularPrice;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Add to shopping list</Text>
              <Text style={styles.subtitle} numberOfLines={2}>{product?.name ?? 'Product'} · {formatCurrency(price)}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close"><Ionicons name="close" size={22} color={colors.text} /></Pressable>
          </View>

          <View style={styles.createRow}>
            <TextInput value={newName} onChangeText={setNewName} placeholder="New list name" placeholderTextColor={colors.faint} style={styles.input} />
            <Pressable onPress={createAndAdd} disabled={creating} style={[styles.createBtn, creating && { opacity: 0.6 }]}>
              <Text style={styles.createBtnText}>{creating ? '...' : 'Create'}</Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={{ padding: SPACING.lg, alignItems: 'center' }}><ActivityIndicator color={colors.primary} /></View>
          ) : (
            <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
              {lists.length === 0 ? <Text style={styles.empty}>No lists yet. Create one above.</Text> : null}
              {lists.map((list) => (
                <Pressable key={list.id} onPress={() => addToList(list.id)} disabled={busyId === list.id} style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.85 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listName}>{list.name}</Text>
                    <Text style={styles.listMeta}>{list.distinctProducts} products · {formatCurrency(list.estimatedTotal)}</Text>
                  </View>
                  {busyId === list.id ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="add-circle-outline" size={22} color={colors.primaryDark} />}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: SPACING.lg, gap: SPACING.md, maxHeight: '80%' },
    header: { flexDirection: 'row', gap: SPACING.md, alignItems: 'flex-start' },
    title: { fontSize: 18, fontWeight: '900', color: colors.text },
    subtitle: { fontSize: 13, color: colors.muted, marginTop: 4 },
    createRow: { flexDirection: 'row', gap: SPACING.sm },
    input: { flex: 1, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 10, fontSize: 14, color: colors.text },
    createBtn: { backgroundColor: colors.primary, borderRadius: RADIUS.md, paddingHorizontal: 14, justifyContent: 'center' },
    createBtnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
    empty: { fontSize: 13, color: colors.muted, paddingVertical: SPACING.md },
    listRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, backgroundColor: colors.background },
    listName: { fontSize: 14, fontWeight: '800', color: colors.text },
    listMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  });
}
