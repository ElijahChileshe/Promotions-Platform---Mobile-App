import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import { getBusinessAnalytics } from '../api/businessApi';
import { getApiErrorMessage } from '../api/apiClient';

function Stat({ label, value, styles }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function RetailerAnalyticsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      setData(await getBusinessAnalytics());
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load analytics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && !data) return <LoadingIndicator label="Loading analytics…" />;
  if (error && !data) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  const summary = data?.summary ?? data ?? {};
  const topPromotions = data?.topPromotions ?? data?.promotions ?? [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}>
      <Text style={styles.title}>Performance</Text>
      <Text style={styles.subtitle}>Real metrics from your business activity.</Text>

      <View style={styles.grid}>
        <Stat label="Total promotions" value={String(summary.totalPromotions ?? summary.promotionCount ?? 0)} styles={styles} />
        <Stat label="Active promotions" value={String(summary.activePromotions ?? summary.activeCount ?? 0)} styles={styles} />
        <Stat label="Views" value={String(summary.totalViews ?? summary.views ?? 0)} styles={styles} />
        <Stat label="Engagements" value={String(summary.totalEngagements ?? summary.engagements ?? 0)} styles={styles} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top promotions</Text>
        {topPromotions.length === 0 ? (
          <Text style={styles.muted}>No promotion performance data yet.</Text>
        ) : topPromotions.slice(0, 8).map((p) => (
          <View key={p.id || p.promotionId || p.title} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>{p.title ?? p.name ?? 'Promotion'}</Text>
              <Text style={styles.muted}>{String(p.status ?? '').toLowerCase() || 'status unknown'}</Text>
            </View>
            <Text style={styles.rowValue}>{String(p.views ?? p.viewCount ?? p.totalViews ?? 0)} views</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xl * 2 },
    title: { fontSize: 24, fontWeight: '900', color: colors.text },
    subtitle: { fontSize: 14, color: colors.muted },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    stat: { width: '48%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.md },
    statValue: { fontSize: 22, fontWeight: '900', color: colors.text },
    statLabel: { fontSize: 12, color: colors.muted, marginTop: 4 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.md, alignItems: 'center' },
    rowTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    rowValue: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
    muted: { fontSize: 12, color: colors.muted, marginTop: 2 },
  });
}
