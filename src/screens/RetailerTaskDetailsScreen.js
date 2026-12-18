import React, { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import { addTaskComment, getTask, updateTaskStatus } from '../api/taskApi';
import { getApiErrorMessage } from '../api/apiClient';
import { formatDate } from '../utils/format';

const STATUS_OPTIONS = [
  { value: 'todo', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'under_review', label: 'Under review' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function RetailerTaskDetailsScreen({ route }) {
  const { taskId } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const headerHeight = useHeaderHeight();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const t = await getTask(taskId);
      setTask(t);
      setError('');
    } catch (e) { setError(getApiErrorMessage(e, 'Unable to load task.')); }
    finally { setLoading(false); }
  }, [taskId]);

  useEffect(() => { load(); }, [load]);

  async function changeStatus(status) {
    if (busy) return;
    setBusy(true);
    try { setTask(await updateTaskStatus(taskId, status)); }
    catch (e) { setError(getApiErrorMessage(e, 'Unable to update task.')); }
    finally { setBusy(false); }
  }

  async function submitComment() {
    const body = comment.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      await addTaskComment(taskId, body);
      setComment('');
      await load();
    } catch (e) { setError(getApiErrorMessage(e, 'Unable to add comment.')); }
    finally { setBusy(false); }
  }

  if (loading && !task) return <LoadingIndicator label="Loading task…" />;
  if (error && !task) return <View style={styles.center}><ErrorMessage message={error} onRetry={load} /></View>;
  if (!task) return null;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={headerHeight}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.meta}>Status: {String(task.status).replace('_',' ').toLowerCase()} · Priority: {String(task.priority || 'medium').toLowerCase()}</Text>
        {task.dueAt ? <Text style={styles.meta}>Due: {formatDate(task.dueAt)}</Text> : null}
        {task.assignedTo ? <Text style={styles.meta}>Assigned to: {task.assignedTo.firstName} {task.assignedTo.lastName ?? ''}</Text> : null}
        {task.description ? <View style={styles.card}><Text style={styles.cardTitle}>Description</Text><Text style={styles.body}>{task.description}</Text></View> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Update status</Text>
          <View style={styles.chips}>
            {STATUS_OPTIONS.map((opt) => {
              const active = String(task.status).toLowerCase() === opt.value;
              return (
                <Pressable key={opt.value} onPress={() => changeStatus(opt.value)} style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Comments</Text>
          {(task.comments ?? []).length === 0 ? <Text style={styles.body}>No comments yet.</Text> : (task.comments ?? []).map((c) => (
            <View key={c.id} style={styles.comment}>
              <Text style={styles.commentMeta}>{c.author?.firstName ? `${c.author.firstName} ${c.author.lastName ?? ''}` : 'User'} · {formatDate(c.createdAt)}</Text>
              <Text style={styles.body}>{c.body}</Text>
            </View>
          ))}
          <TextInput style={styles.input} value={comment} onChangeText={setComment} placeholder="Add a comment…" placeholderTextColor={colors.faint} multiline />
          <Pressable onPress={submitComment} disabled={busy || !comment.trim()} style={({ pressed }) => [styles.button, (busy || !comment.trim()) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
            <Text style={styles.buttonText}>Add comment</Text>
          </Pressable>
        </View>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl * 2 },
    title: { fontSize: 24, fontWeight: '900', color: colors.text },
    meta: { fontSize: 13, color: colors.muted, textTransform: 'capitalize' },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.sm },
    cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
    body: { fontSize: 14, color: colors.text, lineHeight: 20 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: colors.surfaceAlt },
    chipActive: { backgroundColor: colors.primary },
    chipText: { fontSize: 12, fontWeight: '700', color: colors.muted },
    chipTextActive: { color: '#FFFFFF' },
    comment: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACING.sm, gap: 4 },
    commentMeta: { fontSize: 11, color: colors.faint },
    input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 10, color: colors.text, backgroundColor: colors.background },
    button: { backgroundColor: colors.primary, borderRadius: RADIUS.md, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    buttonText: { color: '#FFFFFF', fontWeight: '800' },
  });
}
