import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import apiClient, { getApiErrorMessage } from '../api/apiClient';
import { formatDate } from '../utils/format';

export default function RetailerMessagesScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await apiClient.get('/retailer/conversations');
      setItems(data?.data?.conversations ?? []);
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load messages.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && items.length === 0) return <LoadingIndicator label="Loading messages…" />;
  if (error && items.length === 0) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState title="No messages yet" message="Customer enquiries will appear here when they contact your business." />}
        renderItem={({ item }) => (
          <Pressable onPress={() => navigation.navigate('RetailerConversation', { conversationId: item.id, title: item.customer?.name ?? 'Conversation' })} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
            <View style={styles.top}>
              <Text style={styles.name} numberOfLines={1}>{item.customer?.name ?? 'Customer'}</Text>
              <Text style={styles.time}>{item.lastMessageAt ? formatDate(item.lastMessageAt) : ''}</Text>
            </View>
            <Text style={styles.product} numberOfLines={1}>{item.product?.name ? `About: ${item.product.name}` : 'General enquiry'}</Text>
            <View style={styles.previewRow}>
              <Text style={styles.preview} numberOfLines={1}>{item.lastMessagePreview || 'No messages yet'}</Text>
              {item.unreadCount > 0 ? <View style={styles.unread}><Text style={styles.unreadText}>{item.unreadCount}</Text></View> : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    list: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 4 },
    top: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
    name: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
    time: { fontSize: 11, color: colors.faint },
    product: { fontSize: 12, color: colors.primaryDark, fontWeight: '600' },
    previewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, marginTop: 2 },
    preview: { flex: 1, fontSize: 13, color: colors.muted },
    unread: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
    unreadText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  });
}
