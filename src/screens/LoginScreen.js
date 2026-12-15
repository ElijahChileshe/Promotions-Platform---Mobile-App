import React, { useState } from 'react';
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
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await login({ email: email.trim().toLowerCase(), password });

      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Tabs', { screen: 'Account' });
      }
    } catch (requestError) {
      setSubmitError(
        getApiErrorMessage(requestError, 'Unable to sign in right now. Please try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Logo variant="hero" />
        </View>

        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Sign in to save promotions and pick up where you left off. Use your
          customer account — retailer teams sign in on the web app with their
          separate accounts.
        </Text>

        {submitError ? <ErrorMessage message={submitError} /> : null}

        <View style={styles.form}>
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
            label="Password"
            error={errors.password}
            secure
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            textContentType="password"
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
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>New to Promotions Platform?</Text>
          <Pressable onPress={() => navigation.navigate('Register')}>
            <Text style={styles.footerLink}>Create an account</Text>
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
