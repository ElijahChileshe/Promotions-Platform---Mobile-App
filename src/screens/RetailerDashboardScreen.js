import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import BusinessLogo from '../components/BusinessLogo';
import apiClient, { getApiErrorMessage } from '../api/apiClient';

function formatStatus(value) {
  const raw = String(value || '').trim();
  if (!raw) return '—';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function statusTone(status, colors) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'APPROVED' || normalized === 'ACTIVE') {
    return { bg: colors.primarySoft, fg: colors.primaryDark, label: formatStatus(status) };
  }
  if (normalized === 'PENDING') {
    return { bg: colors.amberSoft, fg: colors.amber, label: formatStatus(status) };
  }
  if (normalized === 'SUSPENDED' || normalized === 'REJECTED') {
    return { bg: colors.dangerSoft, fg: colors.danger, label: formatStatus(status) };
  }
  return { bg: colors.surfaceAlt, fg: colors.muted, label: formatStatus(status) };
}

function StatCard({ icon, label, value, tint, tintSoft, styles }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: tintSoft }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function ActionRow({ icon, title, hint, onPress, colors, styles, showBorder = true }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionRow, !showBorder && styles.actionRowLast, pressed && { opacity: 0.82 }]}
      accessibilityRole="button"
    >
      <View style={styles.actionIconWrap}>
        <Ionicons name={icon} size={18} color={colors.primaryDark} />
      </View>
      <View style={styles.actionTextWrap}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionHint}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

function InfoRow({ icon, label, value, colors, styles, isLast = false }) {
  return (
    <View style={[styles.infoRow, isLast && styles.infoRowLast]}>
      <View style={styles.infoLabelWrap}>
        <Ionicons name={icon} size={15} color={colors.faint} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={2}>{value || '—'}</Text>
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
  const businessName = business?.name ?? user?.business?.name ?? 'Your business';
  const status = statusTone(business?.status, colors);
  const greetingName = user?.firstName ? user.firstName : 'there';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroBrand}>
            <BusinessLogo business={business || { name: businessName }} size={56} style={styles.heroLogo} />
            <View style={styles.heroBrandText}>
              <Text style={styles.eyebrow}>Retailer workspace</Text>
              <Text style={styles.businessName} numberOfLines={2}>{businessName}</Text>
            </View>
          </View>
          <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: status.fg }]} />
            <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.heroDivider} />

        <Text style={styles.greeting}>Welcome back, {greetingName}</Text>
        <Text style={styles.subtitle}>
          Monitor your business performance, manage promotions, and keep up with customer conversations.
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <Text style={styles.sectionHint}>At a glance</Text>
      </View>

      <View style={styles.grid}>
        <StatCard icon="pricetag" label="Total promotions" value={String(data?.promotionCount ?? 0)} tint={colors.primaryDark} tintSoft={colors.primarySoft} styles={styles} />
        <StatCard icon="flash" label="Active promotions" value={String(data?.activePromotions ?? 0)} tint={colors.amber} tintSoft={colors.amberSoft} styles={styles} />
        <StatCard icon="chatbubbles" label="Unread messages" value={String(data?.unreadMessages ?? 0)} tint={colors.sky} tintSoft={colors.skySoft} styles={styles} />
        <StatCard icon="storefront" label="Account status" value={status.label} tint={status.fg} tintSoft={status.bg} styles={styles} />
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Quick actions</Text>
          <Text style={styles.cardHint}>Jump to key areas</Text>
        </View>
        <ActionRow
          icon="checkbox-outline"
          title="Tasks"
          hint="View and update team tasks"
          onPress={() => navigation.navigate('RetailerTasks')}
          colors={colors}
          styles={styles}
        />
        <ActionRow
          icon="bar-chart-outline"
          title="Analytics"
          hint="Track real promotion performance"
          onPress={() => navigation.navigate('RetailerAnalytics')}
          colors={colors}
          styles={styles}
          showBorder={false}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Business overview</Text>
          <Text style={styles.cardHint}>Your account details</Text>
        </View>
        <InfoRow icon="business-outline" label="Business name" value={business?.name ?? businessName} colors={colors} styles={styles} />
        <InfoRow icon="mail-outline" label="Email" value={business?.contactEmail ?? user?.email ?? '—'} colors={colors} styles={styles} />
        <InfoRow icon="call-outline" label="Phone" value={business?.contactPhone ?? '—'} colors={colors} styles={styles} />
        <InfoRow icon="location-outline" label="Location" value={business?.location ?? '—'} colors={colors} styles={styles} isLast />
      </View>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xl * 2 },

    heroCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg + 4,
      padding: SPACING.lg,
      overflow: 'hidden',
    },
    heroTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: SPACING.md,
    },
    heroBrand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      flex: 1,
      minWidth: 0,
    },
    heroLogo: {
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroBrandText: { flex: 1, minWidth: 0 },
    eyebrow: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.primaryDark,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 4,
    },
    businessName: { fontSize: 22, fontWeight: '900', color: colors.text, lineHeight: 28 },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADIUS.pill,
      alignSelf: 'flex-start',
    },
    statusDot: { width: 7, height: 7, borderRadius: 4 },
    statusText: { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
    heroDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginTop: SPACING.lg,
      marginBottom: SPACING.lg,
    },
    greeting: { fontSize: 18, fontWeight: '800', color: colors.text },
    subtitle: { fontSize: 13, color: colors.muted, lineHeight: 20, marginTop: 6 },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginTop: SPACING.xs,
    },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    sectionHint: { fontSize: 12, color: colors.faint, fontWeight: '600' },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
    statCard: {
      width: '47%',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.md + 2,
      minHeight: 118,
      justifyContent: 'flex-start',
    },
    statIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: SPACING.md,
    },
    statValue: { fontSize: 22, fontWeight: '900', color: colors.text, textTransform: 'capitalize' },
    statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 4 },

    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
    },
    cardHeader: {
      paddingVertical: SPACING.sm,
      marginBottom: SPACING.xs,
    },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    cardHint: { fontSize: 12, color: colors.muted, marginTop: 3 },

    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      paddingVertical: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    actionRowLast: { borderBottomWidth: 0 },
    actionIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionTextWrap: { flex: 1 },
    actionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    actionHint: { fontSize: 12, color: colors.muted, marginTop: 2 },

    infoRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: SPACING.md,
      paddingVertical: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    infoRowLast: { borderBottomWidth: 0, paddingBottom: SPACING.sm },
    infoLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 120 },
    infoLabel: { fontSize: 13, color: colors.muted, fontWeight: '600' },
    infoValue: { fontSize: 13, color: colors.text, fontWeight: '600', flex: 1, textAlign: 'right' },
  });
}
