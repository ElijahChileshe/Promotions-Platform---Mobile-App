import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import apiClient from '../api/apiClient';
import { getApiErrorMessage } from '../api/apiClient';

function StatCard({ icon, label, value, colors, styles }) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}><Ionicons name={icon} size={18} color={colors.primaryDark} /></View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function RetailerDashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [profileRes, promoRes, convRes] = await Promise.allSettled([
        apiClient.get('/business/profile'),
        apiClient.get('/promotions', { params: { pageSize: 50 } }),
        apiClient.get('/retailer/messages/unread-count'),
      ]);

      const profile = profileRes.status === 'fulfilled' ? profileRes.value.data?.data?.business : null;
      const promos = promoRes.status === 'fulfilled' ? (promoRes.value.data?.data?.promotions ?? []) : [];
      const promoTotal = promoRes.status === 'fulfilled'
        ? (promoRes.value.data?.data?.pagination?.total ?? promos.length ?? 0)
        : 0;
      const active = promos.filter((p) => String(p.status || '').toLowerCase() === 'active').length;
      const unread = convRes.status === 'fulfilled' ? (convRes.value.data?.data?.count ?? 0) : 0;

      const firstError = [profileRes, promoRes].find((r) => r.status === 'rejected');
      if (!profile && promos.length === 0 && firstError) {
        throw firstError.reason;
      }

      setData({
        business: profile,
        promotionCount: promoTotal,
        activePromotions: active,
        unreadMessages: unread,
      });
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading && !data) return <LoadingIndicator label="Loading dashboard…" />;
  if (error && !data) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  const business = data?.business;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}>
      <Text style={styles.eyebrow}>Retailer workspace</Text>
      <Text style={styles.title}>{business?.name ?? user?.business?.name ?? 'Your business'}</Text>
      <Text style={styles.subtitle}>Manage your business, promotions, and customer conversations from mobile.</Text>

      <View style={styles.grid}>
        <StatCard icon="pricetag-outline" label="Promotions" value={String(data?.promotionCount ?? 0)} colors={colors} styles={styles} />
        <StatCard icon="chatbubbles-outline" label="Unread messages" value={String(data?.unreadMessages ?? 0)} colors={colors} styles={styles} />
        <StatCard icon="flash-outline" label="Active promos" value={String(data?.activePromotions ?? 0)} colors={colors} styles={styles} />
        <StatCard icon="storefront-outline" label="Business status" value={(business?.status ?? '—').toString()} colors={colors} styles={styles} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick actions</Text>
        <Pressable onPress={() => navigation.navigate('RetailerTasks')} style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.85 }]}>
          <Ionicons name="checkbox-outline" size={18} color={colors.primaryDark} />
          <View style={{ flex: 1 }}>
            <Text style={styles.actionTitle}>Tasks</Text>
            <Text style={styles.actionHint}>View and update team tasks</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.faint} />
        </Pressable>
        <Pressable onPress={() => navigation.navigate('RetailerAnalytics')} style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.85 }]}>
          <Ionicons name="bar-chart-outline" size={18} color={colors.primaryDark} />
          <View style={{ flex: 1 }}>
            <Text style={styles.actionTitle}>Analytics</Text>
            <Text style={styles.actionHint}>View real promotion performance</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.faint} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Business overview</Text>
        <Row label="Name" value={business?.name ?? '—'} styles={styles} />
        <Row label="Email" value={business?.contactEmail ?? user?.email ?? '—'} styles={styles} />
        <Row label="Phone" value={business?.contactPhone ?? '—'} styles={styles} />
        <Row label="Location" value={business?.location ?? '—'} styles={styles} />
      </View>
    </ScrollView>
  );
}

function Row({ label, value, styles }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xl * 2 },
    eyebrow: { fontSize: 12, fontWeight: '700', color: colors.primaryDark, textTransform: 'uppercase' },
    title: { fontSize: 26, fontWeight: '900', color: colors.text },
    subtitle: { fontSize: 14, color: colors.muted, lineHeight: 20 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
    statCard: { width: '47%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.md, gap: 6 },
    statIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    statValue: { fontSize: 20, fontWeight: '900', color: colors.text, textTransform: 'capitalize' },
    statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.md },
    rowLabel: { fontSize: 13, color: colors.muted, fontWeight: '600' },
    rowValue: { fontSize: 13, color: colors.text, fontWeight: '600', flex: 1, textAlign: 'right' },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
    actionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    actionHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  });
}
