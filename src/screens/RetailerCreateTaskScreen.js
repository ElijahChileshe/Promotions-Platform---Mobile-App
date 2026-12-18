import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { createTask } from '../api/taskApi';
import { listTeamMembers } from '../api/businessApi';
import { getApiErrorMessage } from '../api/apiClient';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function RetailerCreateTaskScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const headerHeight = useHeaderHeight();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(''); // YYYY-MM-DD
  const [members, setMembers] = useState([]);
  const [assigneeId, setAssigneeId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try { setMembers(await listTeamMembers()); } catch {}
    })();
  }, []);

  async function handleSave() {
    if (!title.trim()) { Alert.alert('Missing title', 'Task title is required.'); return; }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        assignedToId: assigneeId || undefined,
      };
      if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
        payload.dueDate = dueDate.trim();
        payload.dueTime = '17:00';
      }
      await createTask(payload);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not create task', getApiErrorMessage(e, 'Please check the details and try again.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={headerHeight}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Title *</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Task title" placeholderTextColor={colors.faint} />

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, styles.multiline]} value={description} onChangeText={setDescription} placeholder="What needs to be done?" placeholderTextColor={colors.faint} multiline />

        <Text style={styles.label}>Priority</Text>
        <View style={styles.chips}>
          {PRIORITIES.map((p) => (
            <Pressable key={p} onPress={() => setPriority(p)} style={[styles.chip, priority === p && styles.chipActive]}>
              <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Due date (YYYY-MM-DD, optional)</Text>
        <TextInput style={styles.input} value={dueDate} onChangeText={setDueDate} placeholder="2026-12-31" placeholderTextColor={colors.faint} autoCapitalize="none" />

        <Text style={styles.label}>Assign to (optional)</Text>
        <View style={styles.chips}>
          <Pressable onPress={() => setAssigneeId('')} style={[styles.chip, !assigneeId && styles.chipActive]}>
            <Text style={[styles.chipText, !assigneeId && styles.chipTextActive]}>Unassigned</Text>
          </Pressable>
          {members.map((m) => {
            const id = m.id ?? m.userId;
            const name = m.firstName ? `${m.firstName} ${m.lastName ?? ''}`.trim() : (m.email ?? 'Member');
            return (
              <Pressable key={id} onPress={() => setAssigneeId(id)} style={[styles.chip, assigneeId === id && styles.chipActive]}>
                <Text style={[styles.chipText, assigneeId === id && styles.chipTextActive]} numberOfLines={1}>{name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={handleSave} disabled={saving} style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }, saving && { opacity: 0.6 }]}>
          <Text style={styles.saveText}>{saving ? 'Creating…' : 'Create task'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.sm, paddingBottom: SPACING.xl * 2 },
    label: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: SPACING.sm },
    input: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 10, color: colors.text, backgroundColor: colors.card },
    multiline: { minHeight: 100, textAlignVertical: 'top' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: colors.surfaceAlt },
    chipActive: { backgroundColor: colors.primary },
    chipText: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'capitalize' },
    chipTextActive: { color: '#FFFFFF' },
    saveBtn: { marginTop: SPACING.lg, backgroundColor: colors.primary, minHeight: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
    saveText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  });
}
