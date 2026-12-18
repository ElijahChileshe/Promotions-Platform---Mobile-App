import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import { getPromotion, updatePromotionStatus } from '../api/businessApi';
import { getApiErrorMessage } from '../api/apiClient';
import { formatDate } from '../utils/format';

const STATUS_ACTIONS = [
  { label: 'Activate', value: 'active' },
  { label: 'Schedule', value: 'scheduled' },
  { label: 'Pause/Draft', value: 'draft' },
  { label: 'End', value: 'expired' },
];

export default function RetailerPromotionDetailsScreen({ route }) {
  const { promotionId } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [promotion, setPromotion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      setPromotion(await getPromotion(promotionId));
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load promotion.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [promotionId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function changeStatus(status) {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await updatePromotionStatus(promotionId, status);
      setPromotion((prev) => ({ ...(prev ?? {}), ...(updated ?? {}), status: updated?.status ?? status }));
      await load({ silent: true });
    } catch (e) {
      Alert.alert('Unable to update', getApiErrorMessage(e, 'Could not update promotion status.'));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !promotion) return <LoadingIndicator label="Loading promotion…" />;
  if (error && !promotion) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;
  if (!promotion) return null;

  const status = String(promotion.status || '').toLowerCase();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}>
      {promotion.bannerUrl ? <Image source={{ uri: promotion.bannerUrl }} style={styles.banner} /> : null}
      <Text style={styles.title}>{promotion.title || promotion.name || 'Promotion'}</Text>
      <Text style={styles.meta}>Status: {status}</Text>
      <Text style={styles.meta}>Starts: {promotion.startAt ? formatDate(promotion.startAt) : '—'} · Ends: {promotion.endAt ? formatDate(promotion.endAt) : '—'}</Text>
      {promotion.description ? <Text style={styles.body}>{promotion.description}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Manage status</Text>
        <Text style={styles.hint}>Changes use existing backend permissions/rules.</Text>
        <View style={styles.actions}>
          {STATUS_ACTIONS.map((action) => (
            <Pressable key={action.value} disabled={busy} onPress={() => changeStatus(action.value)} style={({ pressed }) => [styles.action, pressed && { opacity: 0.85 }, busy && { opacity: 0.6 }]}>
              <Text style={styles.actionText}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    banner: { width: '100%', height: 180, borderRadius: RADIUS.lg, backgroundColor: colors.surfaceAlt },
    title: { fontSize: 24, fontWeight: '900', color: colors.text },
    meta: { fontSize: 13, color: colors.muted, textTransform: 'capitalize' },
    body: { fontSize: 14, color: colors.text, lineHeight: 21 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.sm },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    hint: { fontSize: 12, color: colors.muted },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    action: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: RADIUS.md, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border },
    actionText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
  });
}
