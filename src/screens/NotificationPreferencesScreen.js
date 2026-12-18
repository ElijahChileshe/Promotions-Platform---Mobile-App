import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import BusinessLogo from '../components/BusinessLogo';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import FlashMessage from '../components/FlashMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import { getBranches, getCategories } from '../api/categoryApi';
import { listBusinesses } from '../api/businessApi';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../api/notificationApi';
import { getApiErrorMessage } from '../api/apiClient';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  getPushPermissionStatus,
  isExpoGo,
  requestPushPermissionAndRegister,
} from '../utils/pushNotifications';

const FREQUENCY_OPTIONS = [
  {
    value: 'immediate',
    label: 'Immediately',
    description: 'A notification as soon as a matching promotion goes live.',
    icon: 'flash-outline',
  },
  {
    value: 'daily',
    label: 'Daily digest',
    description: 'One summary each evening with everything that matched that day.',
    icon: 'today-outline',
  },
  {
    value: 'weekly',
    label: 'Weekly digest',
    description: 'One summary each Monday with the week’s matching promotions.',
    icon: 'calendar-outline',
  },
  {
    value: 'off',
    label: 'Off',
    description: 'No promotional push notifications.',
    icon: 'notifications-off-outline',
  },
];

function toggleInList(list, value) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export default function NotificationPreferencesScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [enabled, setEnabled] = useState(true);
  const [frequency, setFrequency] = useState('immediate');
  const [messageNotifications, setMessageNotifications] = useState(true);
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');

  const [availableCities, setAvailableCities] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [businessSearchInput, setBusinessSearchInput] = useState('');
  const debouncedBusinessSearch = useDebouncedValue(businessSearchInput, 350);
  const [businessOptions, setBusinessOptions] = useState([]);
  const [selectedBusinesses, setSelectedBusinesses] = useState([]);
  const [businessCache, setBusinessCache] = useState({});

  const [permissionStatus, setPermissionStatus] = useState('unknown');
  const [expoGo] = useState(() => {
    try {
      return isExpoGo();
    } catch {
      return false;
    }
  });
  const [isEnablingPush, setIsEnablingPush] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      setError('');

      try {
        const [preferences, categoryItems, branchData] = await Promise.all([
          getNotificationPreferences(),
          getCategories().catch(() => []),
          getBranches({ pageSize: 50, page: 1 }).catch(() => null),
        ]);

        if (!active) return;

        setEnabled(preferences.enabled ?? true);
        setFrequency(preferences.frequency ?? 'immediate');
        setMessageNotifications(preferences.messageNotifications !== false);
        setLocations(preferences.locations ?? []);
        setCategories(preferences.categories ?? []);
        setKeywords(preferences.productKeywords ?? []);
        setMinimumPrice(preferences.minimumPrice ?? '');
        setMaximumPrice(preferences.maximumPrice ?? '');
        setSelectedBusinesses(preferences.businesses ?? []);
        setBusinessCache(
          Object.fromEntries(
            (preferences.businesses ?? []).map((business) => [
              business.id,
              business,
            ]),
          ),
        );
        setAvailableCategories(categoryItems);
        setAvailableCities(branchData?.cities ?? []);
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load your notification preferences right now. Please try again.',
            ),
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }

      try {
        const permission = await getPushPermissionStatus();
        if (active) {
          setPermissionStatus(
            permission.status === 'granted'
              ? 'granted'
              : permission.status === 'unsupported'
                ? 'unsupported'
                : 'denied',
          );
        }
      } catch {
        if (active) setPermissionStatus('unknown');
      }
    })();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const result = await listBusinesses({
          search: debouncedBusinessSearch || undefined,
          sort: 'name',
          page: 1,
          pageSize: 50,
        });
        if (active) {
          setBusinessOptions(result.businesses);
          setBusinessCache((current) => ({
            ...current,
            ...Object.fromEntries(
              result.businesses.map((business) => [business.id, business]),
            ),
          }));
        }
      } catch {
        // Business picker failure shouldn't block saving other preferences.
      }
    })();

    return () => {
      active = false;
    };
  }, [debouncedBusinessSearch]);

  const selectedBusinessIds = useMemo(
    () => selectedBusinesses.map((business) => business.id),
    [selectedBusinesses],
  );

  function addKeyword() {
    const keyword = keywordInput.trim();
    if (!keyword) return;
    setKeywords((current) => {
      if (current.some((item) => item.toLowerCase() === keyword.toLowerCase())) {
        return current;
      }
      return [...current, keyword];
    });
    setKeywordInput('');
  }

  function editKeyword(keyword) {
    setKeywords((current) => current.filter((item) => item !== keyword));
    setKeywordInput(keyword);
  }

  async function handleEnablePush() {
    Alert.alert(
      'Allow notifications?',
      'We’ll only notify you about promotions that match the preferences you save here — in your chosen towns, businesses, categories, and price range. You can turn this off anytime.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Continue',
          onPress: async () => {
            setIsEnablingPush(true);
            setNotice(null);
            try {
              const result = await requestPushPermissionAndRegister();
              if (result.granted) {
                setPermissionStatus('granted');
                setNotice({
                  tone: 'success',
                  message: 'Push notifications enabled on this device.',
                });
              } else {
                setPermissionStatus('denied');
                setNotice({
                  tone: 'error',
                  message:
                    'Permission was not granted. You can allow notifications in your device settings.',
                });
              }
            } catch (enableError) {
              setNotice({
                tone: 'error',
                message:
                  enableError.message ??
                  'Unable to enable push notifications on this device.',
              });
            } finally {
              setIsEnablingPush(false);
            }
          },
        },
      ],
    );
  }

  async function handleSave() {
    setNotice(null);

    const minValue = minimumPrice.trim();
    const maxValue = maximumPrice.trim();
    const numericPattern = /^\d+(\.\d{1,2})?$/;

    if ((minValue && !numericPattern.test(minValue)) || (maxValue && !numericPattern.test(maxValue))) {
      setNotice({
        tone: 'error',
        message: 'Prices must be valid amounts (e.g. 500 or 1250.50).',
      });
      return;
    }

    if (minValue && maxValue && Number(minValue) > Number(maxValue)) {
      setNotice({
        tone: 'error',
        message: 'Minimum price cannot be higher than maximum price.',
      });
      return;
    }

    setIsSaving(true);

    try {
      await updateNotificationPreferences({
        enabled,
        frequency,
        messageNotifications,
        locations,
        categories,
        productKeywords: keywords,
        minimumPrice: minValue || null,
        maximumPrice: maxValue || null,
        currency: 'ZMW',
        timezone: 'Africa/Lusaka',
        businesses: selectedBusinessIds,
      });
      setNotice({ tone: 'success', message: 'Notification preferences saved.' });
    } catch (requestError) {
      setNotice({
        tone: 'error',
        message: getApiErrorMessage(
          requestError,
          'Unable to save your preferences right now. Please try again.',
        ),
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (!user) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="Sign in to set notification preferences"
          message="Preferences are saved to your customer account."
        />
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  if (isLoading) {
    return <LoadingIndicator label="Loading preferences…" />;
  }

  if (error) {
    return (
      <View style={styles.screen}>
        <ErrorMessage
          message={error}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
      {notice ? (
        <FlashMessage
          tone={notice.tone}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowText}>
            <Text style={styles.cardTitle}>Promotional notifications</Text>
            <Text style={styles.cardHint}>
              Only promotions matching everything below will reach you.
            </Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {expoGo ? (
          <View style={styles.goWarning}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.amber} />
            <Text style={styles.goWarningText}>
              You’re in Expo Go, which cannot receive remote push notifications on
              Android. Open the installed Promotions Platform dev-build app and
              enable notifications there instead — your preferences and history below
              still work here.
            </Text>
          </View>
        ) : null}

        {permissionStatus === 'granted' ? (
          <View style={styles.permissionOk}>
            <Ionicons name="checkmark-circle" size={16} color={colors.primaryDark} />
            <Text style={styles.permissionOkText}>
              Push notifications are enabled on this device.
            </Text>
          </View>
        ) : permissionStatus === 'unsupported' ? (
          <Text style={styles.cardHint}>
            Push notifications need the standalone app (a development build) on a
            physical phone — Expo Go on Android cannot receive remote pushes.
          </Text>
        ) : (
          <>
            <Text style={styles.cardHint}>
              Allow notifications so matching promotions can reach you even when the
              app is closed.
            </Text>
            <Pressable
              onPress={handleEnablePush}
              disabled={isEnablingPush}
              style={({ pressed }) => [
                styles.enableButton,
                pressed && styles.pressed,
                isEnablingPush && styles.disabledButton,
              ]}
            >
              <Ionicons name="notifications-outline" size={17} color={colors.onPrimary} />
              <Text style={styles.enableButtonText}>
                {isEnablingPush ? 'Enabling…' : 'Enable push notifications'}
              </Text>
            </Pressable>
            {permissionStatus === 'denied' ? (
              <Pressable onPress={() => Linking.openSettings()}>
                <Text style={styles.settingsLink}>Open device notification settings</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Message notifications</Text>
        <Text style={styles.cardHint}>Get a push notification when a retailer replies to your chat.</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Retailer message replies</Text>
          <Switch value={messageNotifications} onValueChange={setMessageNotifications} trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#FFFFFF" />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>How often?</Text>
        <View style={styles.frequencyList}>
          {FREQUENCY_OPTIONS.map((option) => {
            const active = frequency === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setFrequency(option.value)}
                style={[styles.frequencyOption, active && styles.frequencyOptionActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Ionicons
                  name={option.icon}
                  size={20}
                  color={active ? colors.primaryDark : colors.muted}
                />
                <View style={styles.frequencyText}>
                  <Text style={styles.frequencyLabel}>{option.label}</Text>
                  <Text style={styles.frequencyDescription}>{option.description}</Text>
                </View>
                {active ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.cardHint}>
          Daily digest at 6:00 PM, weekly digest Mondays at 9:00 AM (Africa/Lusaka).
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Towns</Text>
        <Text style={styles.cardHint}>
          Promotions available in these towns. No selection means everywhere.
        </Text>
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setLocations([])}
            style={[styles.chip, locations.length === 0 && styles.chipActive]}
          >
            <Text style={[styles.chipText, locations.length === 0 && styles.chipTextActive]}>
              All towns
            </Text>
          </Pressable>
          {availableCities.map((town) => {
            const active = locations.includes(town);
            return (
              <Pressable
                key={town}
                onPress={() => setLocations((current) => toggleInList(current, town))}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{town}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Businesses I follow</Text>
        <Text style={styles.cardHint}>
          Choose specific shops and retailers. No selection means promos from every
          business.
        </Text>
        <TextInput
          value={businessSearchInput}
          onChangeText={setBusinessSearchInput}
          placeholder="Search businesses…"
          placeholderTextColor={colors.faint}
          style={styles.searchInput}
          autoCorrect={false}
        />
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setSelectedBusinesses([])}
            style={[styles.chip, selectedBusinesses.length === 0 && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedBusinesses.length === 0 && styles.chipTextActive]}>
              All businesses
            </Text>
          </Pressable>
          {selectedBusinesses.length > 0 ? (
            <Pressable
              onPress={() => setSelectedBusinesses([])}
              style={styles.chip}
            >
              <Text style={styles.chipText}>Clear ({selectedBusinesses.length})</Text>
            </Pressable>
          ) : null}
        </View>

        {businessOptions.length === 0 ? (
          <Text style={styles.cardHint}>No businesses match your search.</Text>
        ) : (
          <View style={styles.businessList}>
            {businessOptions.map((business) => {
              const active = selectedBusinessIds.includes(business.id);
              return (
                <Pressable
                  key={business.id}
                  onPress={() =>
                    setSelectedBusinesses((current) =>
                      active
                        ? current.filter((item) => item.id !== business.id)
                        : [...current, business],
                    )
                  }
                  style={[styles.businessRow, active && styles.businessRowActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <BusinessLogo business={business} size={40} />
                  <View style={styles.businessBody}>
                    <Text style={styles.businessName} numberOfLines={1}>{business.name}</Text>
                    <Text style={styles.businessMeta} numberOfLines={1}>
                      {(business.cities ?? []).join(' · ') || 'Zambia'} ·{' '}
                      {business.promotionCount ?? 0} active promotion(s)
                    </Text>
                  </View>
                  <Ionicons
                    name={active ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={active ? colors.primary : colors.faint}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Categories</Text>
        <Text style={styles.cardHint}>
          No selection means every category.
        </Text>
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setCategories([])}
            style={[styles.chip, categories.length === 0 && styles.chipActive]}
          >
            <Text style={[styles.chipText, categories.length === 0 && styles.chipTextActive]}>
              All categories
            </Text>
          </Pressable>
          {availableCategories.map((item) => {
            const active = categories.includes(item.name);
            return (
              <Pressable
                key={item.name}
                onPress={() => setCategories((current) => toggleInList(current, item.name))}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Products & keywords</Text>
        <Text style={styles.cardHint}>
          Match product names containing these words (e.g. “Samsung”, “rice”). Tap a
          keyword to edit it. Empty means every product.
        </Text>
        <View style={styles.keywordRow}>
          <TextInput
            value={keywordInput}
            onChangeText={setKeywordInput}
            onSubmitEditing={addKeyword}
            placeholder="e.g. Samsung TV"
            placeholderTextColor={colors.faint}
            style={styles.keywordInput}
            returnKeyType="done"
          />
          <Pressable onPress={addKeyword} style={styles.addKeywordButton}>
            <Text style={styles.addKeywordText}>Add</Text>
          </Pressable>
        </View>
        {keywords.length > 0 ? (
          <View style={styles.chipRow}>
            {keywords.map((keyword) => (
              <View key={keyword} style={styles.keywordChip}>
                <Pressable onPress={() => editKeyword(keyword)}>
                  <Text style={styles.keywordChipText}>{keyword}</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setKeywords((current) => current.filter((item) => item !== keyword))
                  }
                  hitSlop={6}
                  accessibilityLabel={`Remove keyword ${keyword}`}
                >
                  <Ionicons name="close-circle" size={16} color={colors.primaryDark} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Promotional price range (ZMW)</Text>
        <Text style={styles.cardHint}>
          Compared against the promotional selling price. Leave blank for no limit.
        </Text>
        <View style={styles.priceRow}>
          <View style={styles.priceField}>
            <Text style={styles.priceLabel}>Minimum</Text>
            <TextInput
              value={minimumPrice}
              onChangeText={setMinimumPrice}
              placeholder="No minimum"
              placeholderTextColor={colors.faint}
              keyboardType="decimal-pad"
              style={styles.priceInput}
            />
          </View>
          <View style={styles.priceField}>
            <Text style={styles.priceLabel}>Maximum</Text>
            <TextInput
              value={maximumPrice}
              onChangeText={setMaximumPrice}
              placeholder="No maximum"
              placeholderTextColor={colors.faint}
              keyboardType="decimal-pad"
              style={styles.priceInput}
            />
          </View>
        </View>
      </View>

      <Pressable
        onPress={handleSave}
        disabled={isSaving}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
          isSaving && styles.disabledButton,
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.primaryButtonText}>
          {isSaving ? 'Saving…' : 'Save preferences'}
        </Text>
      </Pressable>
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
      padding: SPACING.lg,
      gap: SPACING.lg,
      paddingBottom: SPACING.xl * 2,
    },
    card: {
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
    switchRow: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  switchLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  cardHint: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.muted,
    },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: SPACING.md,
    },
    rowText: {
      flex: 1,
      gap: 3,
    },
    goWarning: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: SPACING.sm,
      backgroundColor: colors.amberSoft,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
    },
    goWarningText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: colors.amber,
      fontWeight: '600',
    },
    permissionOk: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      backgroundColor: colors.primarySoft,
      borderRadius: RADIUS.md,
      padding: SPACING.sm,
    },
    permissionOkText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: colors.primaryDark,
    },
    enableButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.sm,
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      height: 48,
      marginTop: SPACING.xs,
    },
    enableButtonText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontWeight: '800',
    },
    settingsLink: {
      color: colors.primaryDark,
      fontWeight: '700',
      fontSize: 13,
      textDecorationLine: 'underline',
    },
    frequencyList: {
      gap: SPACING.sm,
      marginTop: SPACING.xs,
    },
    frequencyOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
    },
    frequencyOptionActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    frequencyText: {
      flex: 1,
      gap: 2,
    },
    frequencyLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    frequencyDescription: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.muted,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.sm,
      marginTop: SPACING.xs,
    },
    chip: {
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
    chipTextActive: {
      color: colors.onPrimary,
    },
    searchInput: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 46,
      fontSize: 15,
      color: colors.text,
      marginTop: SPACING.xs,
    },
    businessList: {
      gap: SPACING.sm,
      marginTop: SPACING.xs,
    },
    businessRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
    },
    businessRowActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    businessAvatar: {
      width: 40,
      height: 40,
      borderRadius: RADIUS.md,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    businessAvatarText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.primaryDark,
    },
    businessBody: {
      flex: 1,
      gap: 2,
    },
    businessName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    businessMeta: {
      fontSize: 12,
      color: colors.muted,
    },
    keywordRow: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.xs,
    },
    keywordInput: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 46,
      fontSize: 15,
      color: colors.text,
    },
    addKeywordButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.lg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    addKeywordText: {
      color: colors.onPrimary,
      fontWeight: '800',
      fontSize: 14,
    },
    keywordChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      backgroundColor: colors.primarySoft,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
    },
    keywordChipText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    priceRow: {
      flexDirection: 'row',
      gap: SPACING.md,
      marginTop: SPACING.xs,
    },
    priceField: {
      flex: 1,
      gap: SPACING.xs,
    },
    priceLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.muted,
    },
    priceInput: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.md,
      height: 48,
      fontSize: 15,
      color: colors.text,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: 16,
      fontWeight: '800',
    },
    pressed: {
      opacity: 0.85,
    },
    disabledButton: {
      opacity: 0.6,
    },
  });
}
