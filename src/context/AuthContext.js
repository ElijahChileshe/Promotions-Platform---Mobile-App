import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';

import { setCustomerToken } from '../api/apiClient';
import {
  addFavorite,
  getCustomerMe,
  listFavorites,
  loginCustomer,
  registerCustomer,
  registerPushToken,
  removeFavorite,
} from '../api/customerApi';
import { listNotifications } from '../api/notificationApi';
import { registerPushTokenIfPermitted } from '../utils/pushNotifications';

const TOKEN_KEY = 'customer_token';
const GUEST_KEY = 'guest_mode';

const AuthContext = createContext({
  user: null,
  isGuest: false,
  favorites: [],
  unreadCount: 0,
  isFavorite: () => false,
  isRestoring: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  continueAsGuest: async () => {},
  exitGuest: async () => {},
  refreshUser: async () => null,
  refreshUnreadCount: async () => 0,
  toggleFavorite: async () => false,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isRestoring, setIsRestoring] = useState(true);
  const userRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const loadFavorites = useCallback(async () => {
    try {
      const items = await listFavorites();
      setFavorites(items);
      return items;
    } catch {
      setFavorites([]);
      return [];
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const result = await listNotifications({ page: 1, pageSize: 1 });
      setUnreadCount(result.unreadCount ?? 0);
      return result.unreadCount ?? 0;
    } catch {
      return 0;
    }
  }, []);

  const applySession = useCallback(
    async (result) => {
      await SecureStore.setItemAsync(TOKEN_KEY, result.token);
      await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
      setIsGuest(false);
      setCustomerToken(result.token);
      setUser(result.customer);
      userRef.current = result.customer;
      await loadFavorites();
      await refreshUnreadCount();
      // If push permission was granted earlier, refresh this device's token.
      void registerPushTokenIfPermitted().catch(() => {});
      return result.customer;
    },
    [loadFavorites, refreshUnreadCount],
  );

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);

        if (!token) {
          const guest = await SecureStore.getItemAsync(GUEST_KEY);
          if (active && guest === '1') {
            setIsGuest(true);
          }
          return;
        }

        setCustomerToken(token);
        const customer = await getCustomerMe();

        if (!active) {
          return;
        }

        setUser(customer);
        userRef.current = customer;
        await loadFavorites();
        await refreshUnreadCount();
        void registerPushTokenIfPermitted().catch(() => {});
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
        setCustomerToken(null);
        if (active) {
          setUser(null);
          userRef.current = null;
          setFavorites([]);
          setUnreadCount(0);
        }
      } finally {
        if (active) {
          setIsRestoring(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [loadFavorites, refreshUnreadCount]);

  // Keep the unread badge live: refresh when a push arrives in the
  // foreground and whenever the app returns to the foreground, instead
  // of waiting for a cold restart.
  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const receivedSubscription =
      Notifications.addNotificationReceivedListener(() => {
        refreshUnreadCount().catch(() => {});
      });

    const appStateSubscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active' && userRef.current) {
          refreshUnreadCount().catch(() => {});
        }
      },
    );

    return () => {
      receivedSubscription.remove();
      appStateSubscription.remove();
    };
  }, [user, refreshUnreadCount]);

  // Keep the backend token current if Expo rotates it while signed in.
  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const subscription = Notifications.addPushTokenListener(async (event) => {
      if (!userRef.current) {
        return;
      }
      try {
        await registerPushToken({
          expoPushToken: event.data,
          platform: Platform.OS,
        });
      } catch {
        // Best-effort: the next launch re-registers if permitted.
      }
    });

    return () => subscription.remove();
  }, [user]);

  const login = useCallback(
    async (payload) => {
      const result = await loginCustomer(payload);
      return applySession(result);
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const result = await registerCustomer(payload);
      return applySession(result);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
    setIsGuest(false);
    setCustomerToken(null);
    setUser(null);
    userRef.current = null;
    setFavorites([]);
    setUnreadCount(0);
  }, []);

  const continueAsGuest = useCallback(async () => {
    await SecureStore.setItemAsync(GUEST_KEY, '1');
    setIsGuest(true);
  }, []);

  const exitGuest = useCallback(async () => {
    await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
    setIsGuest(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const customer = await getCustomerMe();
    setUser(customer);
    userRef.current = customer;
    return customer;
  }, []);

  const isFavorite = useCallback(
    (promotionId) => favorites.some((item) => item.id === promotionId),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (promotionId) => {
      if (!userRef.current) {
        return false;
      }

      if (isFavorite(promotionId)) {
        await removeFavorite(promotionId);
        setFavorites((current) =>
          current.filter((item) => item.id !== promotionId),
        );
        return false;
      }

      const result = await addFavorite(promotionId);
      setFavorites((current) => [
        result.promotion,
        ...current.filter((item) => item.id !== promotionId),
      ]);
      return true;
    },
    [isFavorite],
  );

  const value = useMemo(
    () => ({
      user,
      isGuest,
      favorites,
      unreadCount,
      isFavorite,
      isRestoring,
      login,
      register,
      logout,
      continueAsGuest,
      exitGuest,
      refreshUser,
      refreshUnreadCount,
      toggleFavorite,
    }),
    [
      user,
      isGuest,
      favorites,
      unreadCount,
      isFavorite,
      isRestoring,
      login,
      register,
      logout,
      continueAsGuest,
      exitGuest,
      refreshUser,
      refreshUnreadCount,
      toggleFavorite,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
