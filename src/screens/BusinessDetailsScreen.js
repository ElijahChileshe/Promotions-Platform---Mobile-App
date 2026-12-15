import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import PromotionCard from '../components/PromotionCard';
import { getBusiness } from '../api/businessApi';
import { getApiErrorMessage } from '../api/apiClient';

export default function BusinessDetailsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { id } = route.params;
  const [business, setBusiness] = useState(null);
  const [branches, setBranches] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await getBusiness(id);
      setBusiness(result.business);
      setBranches(result.branches);
      setPromotions(result.promotions);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Unable to load this business right now. Please try again.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (isLoading) {
    return <LoadingIndicator label="Loading business…" />;
  }

  if (error || !business) {
    return (
      <View style={styles.center}>
        <ErrorMessage
          message={error || 'This business is no longer available.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(business.name ?? '?').split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('')}
          </Text>
        </View>
        <View style={styles.headerBody}>
          <Text style={styles.name}>{business.name}</Text>
          <Text style={styles.meta}>
            {(business.cities ?? []).join(' · ') || 'Zambia'}
          </Text>
          <Text style={styles.meta}>
            {business.promotionCount} active promotion
            {business.promotionCount === 1 ? '' : 's'} · {business.productCount}{' '}
            products · {business.branchCount} branches
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Branches</Text>
        {branches.length === 0 ? (
          <EmptyState title="No branches listed" />
        ) : (
          <View style={styles.stack}>
            {branches.map((branch) => (
              <View key={branch.id} style={styles.branchRow}>
                <Ionicons name="storefront-outline" size={18} color={colors.primaryDark} />
                <View>
                  <Text style={styles.branchName}>{branch.name}</Text>
                  <Text style={styles.branchCity}>
                    {branch.city}
                    {branch.address ? ` · ${branch.address}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Promotions from this business</Text>
        {promotions.length === 0 ? (
          <EmptyState
            title="No active promotions"
            message="This business has no promotions running right now."
          />
        ) : (
          <View style={styles.stack}>
            {promotions.map((promotion) => (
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
    padding: SPACING.lg,
    gap: SPACING.xl,
    paddingBottom: SPACING.xl * 2,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerCard: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  headerBody: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  meta: {
    fontSize: 13,
    color: colors.muted,
  },
  section: {
    gap: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  stack: {
    gap: SPACING.md,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  branchName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  branchCity: {
    fontSize: 12,
    color: colors.muted,
  },
  });
}
