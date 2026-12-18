import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { listConversations } from '../api/messagingApi';
import { getApiErrorMessage } from '../api/apiClient';
import { createRealtimeSocket } from '../api/realtime';
import { formatDate } from '../utils/format';
import { registerPushTokenIfPermitted } from '../utils/pushNotifications';

export default function MessagesScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!user) { setItems([]); setLoading(false); return; }
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await listConversations();
      setItems(data ?? []);
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load your messages.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); registerPushTokenIfPermitted().catch(() => {}); }, [load]));

  useEffect(() => {
    let mounted = true;
    let socket;
    (async () => {
      socket = await createRealtimeSocket();
      if (!mounted || !socket) return;
      const refresh = () => { load({ silent: true }); };
      socket.on('message:new', refresh);
      socket.on('conversation:updated', refresh);
      socket.on('conversation:read', refresh);
    })();
    return () => {
      mounted = false;
      if (socket) socket.disconnect();
    };
  }, [load]);

  if (!user) {
    return (
      <View style={styles.center}>
        <EmptyState title="Sign in to view messages" message="You can chat with retailers about products after signing in." />
        <Pressable onPress={() => navigation.navigate('Login')} style={({ pressed }) => [styles.signInBtn, pressed && { opacity: 0.85 }]}>
          <Text style={styles.signInBtnText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  if (loading && items.length === 0) return <LoadingIndicator label="Loading messages…" />;
  if (error && items.length === 0) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  return (
    <View style={styles.screen}>
      <FlatList keyboardShouldPersistTaps="handled"
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState title="No messages yet" message="When you chat with a retailer about a product, your conversations will appear here." />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('Conversation', { conversationId: item.id, title: item.business?.name ?? 'Conversation' })}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.cardTop}>
              <Text style={styles.businessName} numberOfLines={1}>{item.business?.name ?? 'Retailer'}</Text>
              <Text style={styles.time}>{item.lastMessageAt ? formatDate(item.lastMessageAt) : ''}</Text>
            </View>
            <Text style={styles.product} numberOfLines={1}>{item.product?.name ? `About: ${item.product.name}` : 'General enquiry'}</Text>
            <View style={styles.previewRow}>
              <Text style={styles.preview} numberOfLines={1}>{item.lastMessagePreview || 'No messages yet'}</Text>
              <View style={styles.badges}>
                {item.status === 'closed' ? <Text style={styles.closedBadge}>Closed</Text> : null}
                {item.unreadCount > 0 ? <View style={styles.unread}><Text style={styles.unreadText}>{item.unreadCount}</Text></View> : null}
              </View>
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
    center: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: SPACING.lg, gap: SPACING.md },
    list: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 4 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm, alignItems: 'center' },
    businessName: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
    time: { fontSize: 11, color: colors.faint },
    product: { fontSize: 12, color: colors.primaryDark, fontWeight: '600' },
    previewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, marginTop: 2 },
    preview: { flex: 1, fontSize: 13, color: colors.muted },
    badges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    closedBadge: { fontSize: 10, fontWeight: '700', color: colors.muted, backgroundColor: colors.surfaceAlt, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill, overflow: 'hidden' },
    unread: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
    unreadText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
    signInBtn: { alignSelf: 'stretch', backgroundColor: colors.primary, borderRadius: RADIUS.md, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
    signInBtnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '800' },
  });
}
