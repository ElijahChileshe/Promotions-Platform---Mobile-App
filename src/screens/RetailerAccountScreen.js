import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { RADIUS, SPACING } from '../constants/theme';

export default function RetailerAccountScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, logout } = useAuth();
  const name = user?.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : (user?.name ?? 'Retailer');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{(name || 'R').slice(0, 1).toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{user?.email ?? ''}</Text>
          <Text style={styles.role}>Retailer account{user?.business?.name ? ` · ${user.business.name}` : ''}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Mobile access</Text>
        <Text style={styles.help}>You can monitor your dashboard, promotions, and customer messages from mobile. For full setup (products, advanced settings), use the web workspace.</Text>
      </View>

      <Pressable onPress={logout} style={({ pressed }) => [styles.logout, pressed && { opacity: 0.85 }]} accessibilityRole="button">
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.lg, gap: SPACING.lg },
    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: RADIUS.lg, padding: SPACING.lg, flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
    avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '900', color: colors.primaryDark },
    name: { fontSize: 17, fontWeight: '800', color: colors.text },
    email: { fontSize: 13, color: colors.muted, marginTop: 2 },
    role: { fontSize: 12, color: colors.primaryDark, fontWeight: '700', marginTop: 4 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
    help: { fontSize: 13, color: colors.muted, lineHeight: 20, marginTop: 6, flex: 1 },
    logout: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FECACA', backgroundColor: '#FEF2F2', borderRadius: RADIUS.md, minHeight: 48 },
    logoutText: { color: colors.danger, fontWeight: '800', fontSize: 15 },
  });
}
