import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import Logo from '../components/Logo';
import TextField from '../components/TextField';
import { getApiErrorMessage } from '../api/apiClient';

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, sessionType, register, isGuest } = useAuth();

  // If we're already signed in as a customer (e.g. after auth-state branch
  // switch preserves this route), leave the auth screen.
  useEffect(() => {
    if (user && sessionType === 'customer') {
      const routeNames = navigation.getState?.()?.routeNames ?? [];
      if (routeNames.includes('Tabs')) {
        navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
      }
    }
  }, [user, sessionType, navigation]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [town, setTown] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (!name.trim()) next.name = 'Name is required.';
    if (!email.trim()) next.email = 'Email is required.';
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const wasGuest = isGuest;
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        town: town.trim() || undefined,
        password,
      });

      // If already on the customer stack (guest flow), leave now.
      // If on the auth-only stack, the effect above redirects after the
      // navigator switches branches to one that contains Tabs.
      const routeNames = navigation.getState?.()?.routeNames ?? [];
      if (wasGuest && routeNames.includes('Tabs')) {
        navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
      }
    } catch (requestError) {
      setSubmitError(
        getApiErrorMessage(
          requestError,
          'Unable to create your account right now. Please try again.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Logo variant="hero" />
        </View>

        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>
          Save promotions, follow your favourite towns, and never miss a deal.
        </Text>

        {submitError ? <ErrorMessage message={submitError} /> : null}

        <View style={styles.form}>
          <TextField
            label="Full name"
            error={errors.name}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            textContentType="name"
          />
          <TextField
            label="Email"
            error={errors.email}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
          />
          <TextField
            label="Phone (optional)"
            value={phone}
            onChangeText={setPhone}
            placeholder="+260 …"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
          />
          <TextField
            label="Your town (optional)"
            value={town}
            onChangeText={setTown}
            placeholder="e.g. Lusaka"
          />
          <TextField
            label="Password"
            error={errors.password}
            secure
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            textContentType="newPassword"
          />
          <TextField
            label="Confirm password"
            error={errors.confirmPassword}
            secure
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repeat your password"
            textContentType="newPassword"
            onSubmitEditing={handleSubmit}
          />

          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
              isSubmitting && styles.disabledButton,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flexGrow: 1,
      padding: SPACING.xl,
      paddingTop: SPACING.xl * 2,
      justifyContent: 'flex-start',
      gap: SPACING.md,
    },
    hero: {
      alignItems: 'center',
      marginBottom: SPACING.md,
    },
    title: {
      fontSize: 26,
      fontWeight: '800',
      color: colors.text,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 15,
      lineHeight: 21,
      color: colors.muted,
      textAlign: 'center',
    },
    form: {
      gap: SPACING.md,
      marginTop: SPACING.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: SPACING.sm,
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
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: SPACING.xs,
      marginTop: SPACING.md,
    },
    footerText: {
      fontSize: 14,
      color: colors.muted,
    },
    footerLink: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.primaryDark,
    },
  });
}
