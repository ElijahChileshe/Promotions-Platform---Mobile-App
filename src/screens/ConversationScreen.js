import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorMessage from '../components/ErrorMessage';
import { getConversation, markConversationRead, sendMessage } from '../api/messagingApi';
import { getApiErrorMessage } from '../api/apiClient';
import { createRealtimeSocket } from '../api/realtime';
import { formatDate } from '../utils/format';

export default function ConversationScreen({ route, navigation }) {
  const { conversationId } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();
  const headerHeight = useHeaderHeight();
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const socketRef = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await getConversation(conversationId);
      setConversation(data);
      setError('');
      markConversationRead(conversationId).catch(() => {});
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to load this conversation.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [conversationId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    let mounted = true;
    let socket;
    (async () => {
      socket = await createRealtimeSocket();
      if (!mounted || !socket) return;
      socketRef.current = socket;
      socket.emit('conversation:join', { conversationId });
      socket.on('message:new', ({ conversationId: cid, message }) => {
        if (cid !== conversationId || !message) return;
        setConversation((prev) => {
          if (!prev) return prev;
          if ((prev.messages ?? []).some((m) => m.id === message.id)) return prev;
          return { ...prev, messages: [...(prev.messages ?? []), message], lastMessageAt: message.createdAt, lastMessagePreview: message.content };
        });
        markConversationRead(conversationId).catch(() => {});
      });
      socket.on('conversation:updated', ({ conversationId: cid }) => {
        if (cid === conversationId) load({ silent: true });
      });
      socket.on('conversation:read', ({ conversationId: cid }) => {
        if (cid === conversationId) load({ silent: true });
      });
    })();
    return () => {
      mounted = false;
      if (socket) {
        socket.emit('conversation:leave', { conversationId });
        socket.disconnect();
      }
      socketRef.current = null;
    };
  }, [conversationId, load]);

  useEffect(() => {
    const t = setInterval(() => load({ silent: true }), 15000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (conversation?.business?.name) navigation.setOptions({ title: conversation.business.name });
  }, [conversation?.business?.name, navigation]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
  }, [conversation?.messages?.length]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(showEvent, () => {
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 120);
    });
    return () => sub.remove();
  }, []);

  async function handleSend() {
    const content = text.trim();
    if (!content || sending || !conversation) return;
    if (content.length > 2000) { setError('Message is too long (max 2000 characters).'); return; }
    setSending(true);
    try {
      const msg = await sendMessage(conversationId, content);
      setConversation((prev) => {
        if (!prev) return prev;
        const messages = prev.messages ?? [];
        if (messages.some((m) => m.id === msg.id)) return { ...prev, lastMessageAt: msg.createdAt, lastMessagePreview: msg.content };
        return { ...prev, messages: [...messages, msg], lastMessageAt: msg.createdAt, lastMessagePreview: msg.content };
      });
      setText('');
      setError('');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Unable to send message.'));
    } finally {
      setSending(false);
    }
  }

  if (loading && !conversation) return <LoadingIndicator label="Loading conversation…" />;
  if (error && !conversation) return <View style={styles.center}><ErrorMessage message={error} onRetry={() => load()} /></View>;
  if (!conversation) return null;

  const isClosed = conversation.status === 'closed';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={headerHeight}>
      {conversation.product ? (
        <View style={styles.productBanner}>
          <Ionicons name="pricetag-outline" size={16} color={colors.primaryDark} />
          <View style={{ flex: 1 }}>
            <Text style={styles.productLabel}>Enquiry about</Text>
            <Text style={styles.productName} numberOfLines={1}>{conversation.product.name}</Text>
          </View>
        </View>
      ) : null}

      <ScrollView ref={scrollRef} style={styles.messages} contentContainerStyle={styles.messagesContent} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} onContentSizeChange={() => scrollRef.current?.scrollToEnd?.({ animated: false })}>
        {(conversation.messages ?? []).length === 0 ? (
          <Text style={styles.empty}>No messages yet. Send a message to start the conversation.</Text>
        ) : (conversation.messages ?? []).map((m) => {
          const mine = m.senderType === 'customer';
          return (
            <View key={m.id} style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={[styles.msgText, mine ? styles.msgTextMine : styles.msgTextTheirs]}>{m.content}</Text>
                <Text style={[styles.msgTime, mine ? styles.msgTimeMine : styles.msgTimeTheirs]}>{formatDate(m.createdAt)}{mine ? (m.isRead ? ' · ✓✓ Read' : ' · ✓ Sent') : ''}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {error ? <Text style={styles.inlineError}>{error}</Text> : null}

      {isClosed ? (
        <View style={styles.closedBar}><Text style={styles.closedText}>This conversation is closed.</Text></View>
      ) : (
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Type a message…"
            placeholderTextColor={colors.faint}
            multiline
            maxLength={2000}
            editable={!sending}
          />
          <Pressable onPress={handleSend} disabled={sending || !text.trim()} style={({ pressed }) => [styles.sendBtn, (sending || !text.trim()) && styles.sendBtnDisabled, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel="Send message">
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background },
    productBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, margin: SPACING.md, marginBottom: 0, backgroundColor: colors.primarySoft, borderRadius: RADIUS.md, borderWidth: 1, borderColor: '#A7F3D0' },
    productLabel: { fontSize: 10, fontWeight: '700', color: colors.primaryDark, textTransform: 'uppercase' },
    productName: { fontSize: 13, fontWeight: '700', color: colors.text },
    messages: { flex: 1 },
    messagesContent: { padding: SPACING.lg, gap: SPACING.sm, paddingBottom: SPACING.xl },
    empty: { textAlign: 'center', color: colors.muted, fontSize: 14, paddingVertical: SPACING.xl },
    row: { flexDirection: 'row' },
    rowMine: { justifyContent: 'flex-end' },
    rowTheirs: { justifyContent: 'flex-start' },
    bubble: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: SPACING.md, paddingVertical: 10 },
    bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    bubbleTheirs: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
    msgText: { fontSize: 15, lineHeight: 21 },
    msgTextMine: { color: '#FFFFFF' },
    msgTextTheirs: { color: colors.text },
    msgTime: { fontSize: 10, marginTop: 4 },
    msgTimeMine: { color: 'rgba(255,255,255,0.8)', textAlign: 'right' },
    msgTimeTheirs: { color: colors.faint },
    inlineError: { color: colors.danger, fontSize: 12, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xs },
    composer: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm, padding: SPACING.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
    input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, paddingVertical: 10, fontSize: 15, color: colors.text, backgroundColor: colors.background },
    sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    sendBtnDisabled: { opacity: 0.5 },
    closedBar: { padding: SPACING.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surfaceAlt },
    closedText: { textAlign: 'center', color: colors.muted, fontSize: 13, fontWeight: '600' },
  });
}
