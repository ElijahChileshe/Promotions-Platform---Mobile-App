import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

export default function WelcomeScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { continueAsGuest } = useAuth();

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.brandBlock}>
          <Logo />
          <Text style={styles.title}>Discover local deals</Text>
          <Text style={styles.subtitle}>
            Find promotions, products, and businesses near you. Sign in for a personalised experience, or continue as a guest.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => navigation.navigate('Login')}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Sign in</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Register')}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>Create account</Text>
          </Pressable>

          <Pressable
            onPress={continueAsGuest}
            style={({ pressed }) => [styles.guestButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.guestButtonText}>Continue as guest</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <Text style={styles.footer}>You can sign in later from the Account tab.</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      padding: SPACING.xl,
      justifyContent: 'space-between',
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      gap: SPACING.xl * 1.5,
    },
    brandBlock: {
      alignItems: 'center',
      gap: SPACING.md,
    },
    title: {
      fontSize: 28,
      fontWeight: '900',
      color: colors.text,
      textAlign: 'center',
      marginTop: SPACING.md,
    },
    subtitle: {
      fontSize: 15,
      lineHeight: 22,
      color: colors.muted,
      textAlign: 'center',
      maxWidth: 320,
    },
    actions: {
      gap: SPACING.md,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.lg,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: 16,
      fontWeight: '800',
    },
    secondaryButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.lg,
    },
    secondaryButtonText: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    guestButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.xs,
      minHeight: 44,
      paddingHorizontal: SPACING.lg,
    },
    guestButtonText: {
      color: colors.muted,
      fontSize: 15,
      fontWeight: '600',
    },
    pressed: { opacity: 0.85 },
    footer: {
      textAlign: 'center',
      fontSize: 12,
      color: colors.faint,
      paddingBottom: SPACING.md,
    },
  });
}
