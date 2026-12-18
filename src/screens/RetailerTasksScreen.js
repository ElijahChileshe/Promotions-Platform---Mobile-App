import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { listTasks } from '../api/taskApi';
import { getApiErrorMessage } from '../api/apiClient';
import { formatDate } from '../utils/format';

const FILTERS = ['all', 'todo', 'in_progress', 'under_review', 'completed', 'overdue'];

function isOverdue(task) {
  if (!task?.dueAt) return false;
  const status = String(task.status || '').toLowerCase();
  if (['completed', 'cancelled'].includes(status)) return false;
  return new Date(task.dueAt).getTime() < Date.now();
}

function statusMeta(status, colors) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') return { label: 'Completed', bg: '#DCFCE7', fg: '#166534' };
  if (s === 'in_progress') return { label: 'In progress', bg: '#DBEAFE', fg: '#1D4ED8' };
  if (s === 'under_review') return { label: 'Under review', bg: '#FEF3C7', fg: '#92400E' };
  if (s === 'cancelled') return { label: 'Cancelled', bg: '#F3F4F6', fg: '#6B7280' };
  return { label: 'Pending', bg: colors.surfaceAlt, fg: colors.muted };
}

export default function RetailerTasksScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await listTasks({ pageSize: 50 });
      setItems(res.tasks ?? []);
      setSummary(res.summary ?? null);
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load tasks.'));
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'overdue') return items.filter(isOverdue);
    return items.filter((t) => String(t.status).toLowerCase() === filter);
  }, [items, filter]);

  if (loading && items.length === 0) return <LoadingIndicator label="Loading tasks…" />;
  if (error && items.length === 0) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;

  const counts = {
    total: summary?.total ?? items.length,
    todo: summary?.todo ?? items.filter((t) => String(t.status).toLowerCase() === 'todo').length,
    inProgress: summary?.inProgress ?? items.filter((t) => String(t.status).toLowerCase() === 'in_progress').length,
    completed: summary?.completed ?? items.filter((t) => String(t.status).toLowerCase() === 'completed').length,
    overdue: items.filter(isOverdue).length,
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ silent: true }); }} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={{ gap: SPACING.md }}>
            <Pressable onPress={() => navigation.navigate('RetailerCreateTask')} style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.85 }]}>
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.createBtnText}>Create task</Text>
            </Pressable>
            <View style={styles.statsRow}>
              <Stat label="Total" value={counts.total} colors={colors} styles={styles} />
              <Stat label="Pending" value={counts.todo} colors={colors} styles={styles} />
              <Stat label="In progress" value={counts.inProgress} colors={colors} styles={styles} />
              <Stat label="Overdue" value={counts.overdue} colors={colors} styles={styles} />
            </View>
            <ScrollChips filter={filter} setFilter={setFilter} styles={styles} />
          </View>
        }
        ListEmptyComponent={<EmptyState title="No tasks found" message="Tasks assigned to you or your team will appear here." />}
        renderItem={({ item }) => {
          const meta = statusMeta(item.status, colors);
          const overdue = isOverdue(item);
          return (
            <Pressable onPress={() => navigation.navigate('RetailerTaskDetails', { taskId: item.id })} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
              <View style={styles.row}>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                <View style={[styles.badge, { backgroundColor: overdue ? '#FEE2E2' : meta.bg }]}><Text style={[styles.badgeText, { color: overdue ? '#B91C1C' : meta.fg }]}>{overdue ? 'Overdue' : meta.label}</Text></View>
              </View>
              <Text style={styles.meta}>{item.assignedTo?.firstName ? `Assigned: ${item.assignedTo.firstName} ${item.assignedTo.lastName ?? ''}` : 'Unassigned'}{item.dueAt ? ` · Due ${formatDate(item.dueAt)}` : ''}</Text>
              {item.priority ? <Text style={styles.priority}>Priority: {String(item.priority).toLowerCase()}</Text> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

function Stat({ label, value, colors, styles }) {
  return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
}

function ScrollChips({ filter, setFilter, styles }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {FILTERS.map((f) => (
        <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, filter === f && styles.chipActive]}>
          <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f.replace('_', ' ')}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    list: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    stat: { width: '48%', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, padding: SPACING.md },
    statValue: { fontSize: 20, fontWeight: '900', color: colors.text },
    statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: RADIUS.pill, backgroundColor: colors.surfaceAlt },
    chipActive: { backgroundColor: colors.primary },
    chipText: { fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'capitalize' },
    chipTextActive: { color: '#FFFFFF' },
    createBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.md },
    createBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 6 },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
    title: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
    badge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
    badgeText: { fontSize: 10, fontWeight: '800' },
    meta: { fontSize: 12, color: colors.muted },
    priority: { fontSize: 12, color: colors.primaryDark, fontWeight: '600', textTransform: 'capitalize' },
  });
}
