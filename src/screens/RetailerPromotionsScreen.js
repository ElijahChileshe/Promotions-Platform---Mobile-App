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

function statusColor(status, colors) {
  const s = String(status || '').toLowerCase();
  if (s === 'active') return { bg: colors.primarySoft, fg: colors.primaryDark };
  if (s === 'scheduled') return { bg: '#DBEAFE', fg: '#1D4ED8' };
  if (s === 'draft') return { bg: colors.surfaceAlt, fg: colors.muted };
  return { bg: '#FEE2E2', fg: '#B91C1C' };
}

export default function RetailerPromotionsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await apiClient.get('/promotions', { params: { pageSize: 50 } });
      setItems(data?.data?.promotions ?? []);
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load promotions.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && items.length === 0) return <LoadingIndicator label="Loading promotions…" />;
  if (error && items.length === 0) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState title="No promotions yet" message="Create promotions from the web dashboard. They’ll appear here for quick monitoring." />}
        renderItem={({ item }) => {
          const sc = statusColor(item.status, colors);
          return (
            <Pressable onPress={() => navigation.navigate('RetailerPromotionDetails', { promotionId: item.id })} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
              <View style={styles.row}>
                <Text style={styles.name} numberOfLines={2}>{item.title || item.name || 'Promotion'}</Text>
                <View style={[styles.badge, { backgroundColor: sc.bg }]}><Text style={[styles.badgeText, { color: sc.fg }]}>{String(item.status || '').toLowerCase()}</Text></View>
              </View>
              <Text style={styles.meta}>{item.startAt ? `Starts: ${formatDate(item.startAt)}` : 'No start date'}{item.endAt ? ` · Ends: ${formatDate(item.endAt)}` : ''}</Text>
              {item.description ? <Text style={styles.desc} numberOfLines={2}>{item.description}</Text> : null}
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
    center: { flex: 1, backgroundColor: colors.background },
    list: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 6 },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm, alignItems: 'flex-start' },
    name: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
    badge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
    badgeText: { fontSize: 10, fontWeight: '800', textTransform: 'capitalize' },
    meta: { fontSize: 12, color: colors.muted },
    desc: { fontSize: 13, color: colors.text, lineHeight: 18 },
  });
}
