import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { listConversations } from '../api/messagingApi';
import Logo from './Logo';

export default function AppTopBar() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, sessionType, unreadCount } = useAuth();
  const navigation = useNavigation();
  const styles = createStyles(colors);
  const [messageUnread, setMessageUnread] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      if (!user || sessionType !== 'customer') { if (active) setMessageUnread(0); return; }
      try {
        const items = await listConversations();
        const total = (items ?? []).reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0);
        if (active) setMessageUnread(total);
      } catch {}
    };
    load();
    const t = setInterval(load, 20000);
    return () => { active = false; clearInterval(t); };
  }, [user, sessionType]));

  return (
    <View style={styles.bar}>
      <View style={styles.logoWrap}>
        <Logo />
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={() => navigation.navigate('Messages')}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Messages"
        >
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primaryDark} />
          {messageUnread > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{messageUnread > 99 ? '99+' : messageUnread}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={20} color={colors.primaryDark} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={toggleTheme}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.primaryDark} />
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: SPACING.md,
    },
    logoWrap: { flex: 1, minWidth: 0 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.82 },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
      borderWidth: 1.5,
      borderColor: colors.card,
    },
    badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  });
}
