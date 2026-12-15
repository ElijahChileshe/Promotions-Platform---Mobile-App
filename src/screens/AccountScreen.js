import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import FlashMessage from '../components/FlashMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import Logo from '../components/Logo';
import PromotionCard from '../components/PromotionCard';
import TextField from '../components/TextField';
import { updateCustomerMe } from '../api/customerApi';
import { getApiErrorMessage } from '../api/apiClient';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

export default function AccountScreen({ navigation }) {
  const { colors, preference, setPreference } = useTheme();
  const styles = createStyles(colors);
  const { user, favorites, isRestoring, logout, refreshUser } = useAuth();

  const [town, setTown] = useState('');
  const [name, setName] = useState('');
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setTown(user.town ?? '');
      setName(user.name ?? '');
    }
  }, [user]);

  async function handleSaveProfile() {
    setIsSaving(true);
    setNotice(null);

    try {
      await updateCustomerMe({
        name: name.trim() || undefined,
        town: town.trim() || null,
      });
      await refreshUser();
      setNotice({ tone: 'success', message: 'Profile saved.' });
    } catch (requestError) {
      setNotice({
        tone: 'error',
        message: getApiErrorMessage(
          requestError,
          'Unable to save your profile right now. Please try again.',
        ),
      });
    } finally {
      setIsSaving(false);
    }
  }

  const themeSelector = (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Appearance</Text>
      <Text style={styles.cardHint}>
        Choose how the app looks. Your choice is saved on this device.
      </Text>
      <View style={styles.themeRow}>
        {THEME_OPTIONS.map((option) => {
          const active = preference === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setPreference(option.value)}
              style={[styles.themeOption, active && styles.themeOptionActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Ionicons
                name={option.icon}
                size={18}
                color={active ? colors.onPrimary : colors.muted}
              />
              <Text
                style={[
                  styles.themeOptionText,
                  active && { color: colors.onPrimary },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  if (isRestoring) {
    return <LoadingIndicator label="Loading your account…" />;
  }

  if (!user) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Logo variant="hero" />
        </View>

        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.body}>
          Sign in to save promotions and follow deals in your town. Browsing is
          always free — no account needed to look around.
        </Text>

        {themeSelector}

        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>Sign in</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Register')}
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>Create an account</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const initials = (user.name ?? '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.contentLeft}>
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.profileText}>
          <Text style={styles.profileName}>{user.name}</Text>
          <Text style={styles.profileEmail}>{user.email}</Text>
          {user.town ? (
            <Text style={styles.profileTown}>
              <Ionicons name="location-outline" size={12} color={colors.muted} />{' '}
              {user.town}
            </Text>
          ) : null}
        </View>
      </View>

      {notice ? (
        <FlashMessage
          tone={notice.tone}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your details</Text>
        <View style={styles.form}>
          <TextField
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
          />
          <TextField
            label="Your town"
            value={town}
            onChangeText={setTown}
            placeholder="e.g. Lusaka"
          />
          <Pressable
            onPress={handleSaveProfile}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
              isSaving && styles.disabledButton,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>
              {isSaving ? 'Saving…' : 'Save changes'}
            </Text>
          </Pressable>
        </View>
      </View>

      {themeSelector}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Saved promotions ({favorites.length})
        </Text>
        {favorites.length === 0 ? (
          <Text style={styles.cardHint}>
            Tap the heart on any promotion to save it here for later.
          </Text>
        ) : (
          <View style={styles.savedList}>
            {favorites.map((promotion) => (
              <PromotionCard
                key={promotion.id}
                promotion={promotion}
                onPress={() =>
                  navigation.navigate('PromotionDetails', { id: promotion.id })
                }
              />
            ))}
          </View>
        )}
      </View>

      <Pressable
        onPress={logout}
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.xl,
      alignItems: 'center',
      gap: SPACING.md,
      paddingTop: SPACING.xl * 2,
      paddingBottom: SPACING.xl * 2,
    },
    contentLeft: {
      padding: SPACING.lg,
      gap: SPACING.lg,
      paddingBottom: SPACING.xl * 2,
    },
    hero: {
      alignItems: 'center',
      marginBottom: SPACING.sm,
    },
    title: {
      fontSize: 24,
      fontWeight: '800',
      color: colors.text,
      textAlign: 'center',
    },
    body: {
      fontSize: 15,
      lineHeight: 22,
      color: colors.muted,
      textAlign: 'center',
    },
    card: {
      alignSelf: 'stretch',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      gap: SPACING.sm,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    cardHint: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.muted,
    },
    themeRow: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.xs,
    },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.xs,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingVertical: SPACING.sm,
      backgroundColor: colors.surfaceAlt,
    },
    themeOptionActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    themeOptionText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    form: {
      gap: SPACING.md,
      marginTop: SPACING.xs,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: RADIUS.md,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'stretch',
    },
    secondaryButtonText: {
      color: colors.primaryDark,
      fontSize: 16,
      fontWeight: '800',
    },
    pressed: {
      opacity: 0.85,
    },
    disabledButton: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: 16,
      fontWeight: '800',
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.primaryDark,
    },
    profileText: {
      flex: 1,
      gap: 2,
    },
    profileName: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
    },
    profileEmail: {
      fontSize: 13,
      color: colors.muted,
    },
    profileTown: {
      fontSize: 13,
      color: colors.muted,
    },
    savedList: {
      gap: SPACING.md,
      marginTop: SPACING.xs,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: RADIUS.md,
      height: 50,
    },
    logoutText: {
      color: colors.danger,
      fontSize: 15,
      fontWeight: '800',
    },
  });
}
