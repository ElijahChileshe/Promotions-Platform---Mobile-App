import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import BusinessLogo from '../components/BusinessLogo';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notificationApi';
import { getApiErrorMessage } from '../api/apiClient';
import { formatDateTime } from '../utils/format';

const PAGE_SIZE = 15;

export default function NotificationsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user, refreshUnreadCount } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const fetchPage = useCallback(
    (targetPage) => listNotifications({ page: targetPage, pageSize: PAGE_SIZE }),
    [],
  );

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await fetchPage(1);
      setNotifications(result.notifications);
      setPage(1);
      setTotalPages(result.pagination.totalPages);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Unable to load your notifications right now. Please try again.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchPage]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadFirstPage();
      }
    }, [user, loadFirstPage]),
  );

  async function handleLoadMore() {
    if (isLoading || isLoadingMore || page >= totalPages) {
      return;
    }

    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const nextPage = page + 1;
      const result = await fetchPage(nextPage);
      setNotifications((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [
          ...current,
          ...result.notifications.filter((item) => !seen.has(item.id)),
        ];
      });
      setPage(nextPage);
      setTotalPages(result.pagination.totalPages);
    } catch (requestError) {
      setLoadMoreError(
        getApiErrorMessage(
          requestError,
          'Unable to load more notifications. Please try again.',
        ),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadFirstPage();
    setIsRefreshing(false);
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
          readAt: item.readAt ?? new Date().toISOString(),
        })),
      );
      await refreshUnreadCount();
    } catch {
      // Non-critical: list refresh will reconcile.
    }
  }

  async function handlePress(notification) {
    if (!notification.isRead) {
      try {
        const updated = await markNotificationRead(notification.id);
        setNotifications((current) =>
          current.map((item) => (item.id === notification.id ? updated : item)),
        );
        await refreshUnreadCount();
      } catch {
        // Still navigate; read state will reconcile on next load.
      }
    }

    if (notification.promotionId) {
      navigation.navigate('PromotionDetails', { id: notification.promotionId });
    }
  }

  if (!user) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="notifications-outline"
          title="Sign in to see notifications"
          message="Your promotion alerts and digests will appear here."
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
    return <LoadingIndicator label="Loading notifications…" />;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Notifications</Text>
        {notifications.some((item) => !item.isRead) ? (
          <Pressable onPress={handleMarkAllRead} accessibilityRole="button">
            <Text style={styles.markAllText}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <ErrorMessage message={error} onRetry={loadFirstPage} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon="notifications-outline"
          title="No notifications yet"
          message="When a promotion matches your preferences, it will show up here."
        />
      ) : (
        <FlatList keyboardShouldPersistTaps="handled"
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handlePress(item)}
              style={({ pressed }) => [
                styles.card,
                !item.isRead && styles.cardUnread,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <View style={styles.iconWrap}>
                {item.business?.logoUrl ? (
                  <BusinessLogo business={item.business} size={42} />
                ) : (
                  <Ionicons
                    name={item.type === 'immediate' ? 'flash-outline' : 'mail-outline'}
                    size={20}
                    color={colors.primaryDark}
                  />
                )}
                {!item.isRead ? <View style={styles.unreadDot} /> : null}
              </View>
              <View style={styles.body}>
                <Text style={[styles.notifTitle, !item.isRead && styles.notifTitleUnread]}>
                  {item.title}
                </Text>
                <Text style={styles.notifBody} numberOfLines={3}>
                  {item.body}
                </Text>
                <Text style={styles.notifMeta}>
                  {item.business?.name ? `${item.business.name} · ` : ''}
                  {formatDateTime(item.createdAt)}
                  {item.type !== 'immediate' ? ` · ${item.type} digest` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.faint} />
            </Pressable>
          )}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            <>
              {isLoadingMore ? (
                <View style={styles.footer}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.footerText}>Loading more…</Text>
                </View>
              ) : null}
              {loadMoreError ? (
                <ErrorMessage message={loadMoreError} onRetry={handleLoadMore} />
              ) : null}
            </>
          }
        />
      )}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      padding: SPACING.lg,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: SPACING.md,
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.text,
    },
    markAllText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    list: {
      gap: SPACING.md,
      paddingBottom: SPACING.xl * 2,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: SPACING.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACING.md,
    },
    cardUnread: {
      borderColor: colors.primary,
    },
    pressed: {
      opacity: 0.85,
    },
    iconWrap: {
      width: 42,
      height: 42,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    unreadDot: {
      position: 'absolute',
      top: 6,
      right: 7,
      width: 9,
      height: 9,
      borderRadius: RADIUS.pill,
      backgroundColor: '#E11D48',
    },
    body: {
      flex: 1,
      gap: 3,
    },
    notifTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
    notifTitleUnread: {
      fontWeight: '800',
    },
    notifBody: {
      fontSize: 14,
      lineHeight: 19,
      color: colors.muted,
    },
    notifMeta: {
      fontSize: 12,
      color: colors.faint,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.sm,
      paddingVertical: SPACING.md,
    },
    footerText: {
      color: colors.muted,
      fontSize: 13,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: RADIUS.md,
      height: 50,
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: SPACING.lg,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontWeight: '800',
    },
  });
}
