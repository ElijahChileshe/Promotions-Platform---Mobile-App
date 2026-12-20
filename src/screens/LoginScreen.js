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

export default function LoginScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, sessionType, login, loginAsRetailer, isGuest } = useAuth();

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

  const [mode, setMode] = useState('customer'); // 'customer' | 'retailer'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    console.log('[LOGIN] submit pressed', { mode, email: email.trim(), hasPassword: Boolean(password), isGuest });
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      console.log('[LOGIN] validation failed', nextErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      if (mode === 'retailer') {
        await loginAsRetailer({ email: email.trim(), password });
        console.log('[LOGIN] retailer login success');
        // Auth state switches the navigator to the retailer branch.
      } else {
        const wasGuest = isGuest;
        await login({ email: email.trim(), password });
        console.log('[LOGIN] customer login success', { wasGuest });
        // If already on the customer stack (guest flow), leave now.
        // If on the auth-only stack, the effect above redirects after the
        // navigator switches branches to one that contains Tabs.
        const routeNames = navigation.getState?.()?.routeNames ?? [];
        if (wasGuest && routeNames.includes('Tabs')) {
          navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
        }
      }
    } catch (error) {
      console.log('[LOGIN] failed', error?.message || String(error));
      setSubmitError(getApiErrorMessage(error, 'Unable to sign in right now. Please try again.'));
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
        <View style={styles.header}>
          <Logo />
          <Text style={styles.title}>Sign in</Text>
          <Text style={styles.subtitle}>
            {mode === 'retailer'
              ? 'Sign in to manage your business on mobile.'
              : 'Save favourites and get notified when promotions match your interests.'}
          </Text>
        </View>

        <View style={styles.segment}>
          <Pressable onPress={() => setMode('customer')} style={[styles.segmentBtn, mode === 'customer' && styles.segmentBtnActive]}>
            <Text style={[styles.segmentText, mode === 'customer' && styles.segmentTextActive]}>Customer</Text>
          </Pressable>
          <Pressable onPress={() => setMode('retailer')} style={[styles.segmentBtn, mode === 'retailer' && styles.segmentBtnActive]}>
            <Text style={[styles.segmentText, mode === 'retailer' && styles.segmentTextActive]}>Retailer</Text>
          </Pressable>
        </View>

        {submitError ? <ErrorMessage message={submitError} /> : null}

        <View style={styles.form}>
          <TextField
            label="Email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            error={errors.email}
            placeholder={mode === 'retailer' ? 'you@business.com' : 'you@example.com'}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            error={errors.password}
            placeholder="Your password"
            secure
            textContentType="password"
          />

          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.pressed,
              isSubmitting && styles.disabled,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Signing in…' : mode === 'retailer' ? 'Sign in as retailer' : 'Sign in'}
            </Text>
          </Pressable>
        </View>

        {mode === 'customer' ? (
          <Pressable
            onPress={() => navigation.navigate('Register')}
            style={styles.footerLink}
            accessibilityRole="button"
          >
            <Text style={styles.footerLinkText}>
              No account yet? <Text style={styles.footerLinkAccent}>Create one</Text>
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.retailerNote}>Use your business account credentials. Retailer registration is done on the web platform.</Text>
        )}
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
    padding: SPACING.xl,
    paddingTop: SPACING.xxl,
    gap: SPACING.xl,
  },
  header: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    marginTop: SPACING.md,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
  },
  form: {
    gap: SPACING.md,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: RADIUS.md,
    minHeight: 52,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  submitButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
  footerLink: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  footerLinkText: {
    fontSize: 14,
    color: colors.muted,
  },
  footerLinkAccent: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: RADIUS.md, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, minHeight: 42, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  segmentBtnActive: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  segmentText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  segmentTextActive: { color: colors.primaryDark },
  retailerNote: { fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  });
}
