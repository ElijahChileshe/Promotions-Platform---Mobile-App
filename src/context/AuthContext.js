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
import { loginRetailer, getRetailerMe } from '../api/retailerAuthApi';
import { registerPushTokenIfPermitted } from '../utils/pushNotifications';

const TOKEN_KEY = 'customer_token';
const SESSION_KEY = 'session_type'; // 'customer' | 'retailer'
const GUEST_KEY = 'guest_mode';

const AuthContext = createContext({
  user: null,
  sessionType: null, // 'customer' | 'retailer' | null
  isGuest: false,
  favorites: [],
  unreadCount: 0,
  isFavorite: () => false,
  isRestoring: true,
  login: async () => {},
  loginAsRetailer: async () => {},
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
  const [sessionType, setSessionType] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isRestoring, setIsRestoring] = useState(true);
  const userRef = useRef(null);
  const sessionTypeRef = useRef(null);

  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { sessionTypeRef.current = sessionType; }, [sessionType]);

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
    if (sessionTypeRef.current !== 'customer') return 0;
    try {
      const result = await listNotifications({ page: 1, pageSize: 1 });
      setUnreadCount(result.unreadCount ?? 0);
      return result.unreadCount ?? 0;
    } catch {
      return 0;
    }
  }, []);

  const applyCustomerSession = useCallback(async (result) => {
    await SecureStore.setItemAsync(TOKEN_KEY, result.token);
    await SecureStore.setItemAsync(SESSION_KEY, 'customer');
    await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
    setIsGuest(false);
    setSessionType('customer');
    setCustomerToken(result.token);
    setUser(result.customer);
    userRef.current = result.customer;
    await loadFavorites();
    await refreshUnreadCount();
    void registerPushTokenIfPermitted().catch(() => {});
    return result.customer;
  }, [loadFavorites, refreshUnreadCount]);

  const applyRetailerSession = useCallback(async (result) => {
    await SecureStore.setItemAsync(TOKEN_KEY, result.token);
    await SecureStore.setItemAsync(SESSION_KEY, 'retailer');
    await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
    setIsGuest(false);
    setSessionType('retailer');
    setCustomerToken(result.token); // same bearer header
    setUser(result.user);
    userRef.current = result.user;
    setFavorites([]);
    setUnreadCount(0);
    return result.user;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        const type = await SecureStore.getItemAsync(SESSION_KEY);
        if (!token) {
          const guest = await SecureStore.getItemAsync(GUEST_KEY);
          if (active && guest === '1') setIsGuest(true);
          return;
        }

        setCustomerToken(token);

        if (type === 'retailer') {
          const retailer = await getRetailerMe();
          if (!active) return;
          setSessionType('retailer');
          setUser(retailer);
          userRef.current = retailer;
          setFavorites([]);
          setUnreadCount(0);
        } else {
          const customer = await getCustomerMe();
          if (!active) return;
          setSessionType('customer');
          setUser(customer);
          userRef.current = customer;
          await loadFavorites();
          await refreshUnreadCount();
          void registerPushTokenIfPermitted().catch(() => {});
        }
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
        await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => {});
        setCustomerToken(null);
        if (active) {
          setUser(null);
          setSessionType(null);
          userRef.current = null;
          setFavorites([]);
          setUnreadCount(0);
        }
      } finally {
        if (active) setIsRestoring(false);
      }
    })();
    return () => { active = false; };
  }, [loadFavorites, refreshUnreadCount]);

  useEffect(() => {
    if (!user || sessionType !== 'customer') return undefined;
    const receivedSubscription = Notifications.addNotificationReceivedListener(() => {
      refreshUnreadCount().catch(() => {});
    });
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && userRef.current && sessionTypeRef.current === 'customer') {
        refreshUnreadCount().catch(() => {});
      }
    });
    return () => {
      receivedSubscription.remove();
      appStateSubscription.remove();
    };
  }, [user, sessionType, refreshUnreadCount]);

  useEffect(() => {
    if (!user || sessionType !== 'customer') return undefined;
    const subscription = Notifications.addPushTokenListener(async (event) => {
      if (!userRef.current) return;
      try {
        await registerPushToken({ expoPushToken: event.data, platform: Platform.OS });
      } catch {}
    });
    return () => subscription.remove();
  }, [user, sessionType]);

  const login = useCallback(async (payload) => {
    const result = await loginCustomer(payload);
    return applyCustomerSession(result);
  }, [applyCustomerSession]);

  const loginAsRetailer = useCallback(async (payload) => {
    const result = await loginRetailer(payload);
    return applyRetailerSession(result);
  }, [applyRetailerSession]);

  const register = useCallback(async (payload) => {
    const result = await registerCustomer(payload);
    return applyCustomerSession(result);
  }, [applyCustomerSession]);

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(GUEST_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => {});
    setIsGuest(false);
    setCustomerToken(null);
    setUser(null);
    setSessionType(null);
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
    if (sessionTypeRef.current === 'retailer') {
      const retailer = await getRetailerMe();
      setUser(retailer);
      userRef.current = retailer;
      return retailer;
    }
    const customer = await getCustomerMe();
    setUser(customer);
    userRef.current = customer;
    return customer;
  }, []);

  const isFavorite = useCallback(
    (promotionId) => favorites.some((item) => item.id === promotionId),
    [favorites],
  );

  const toggleFavorite = useCallback(async (promotionId) => {
    if (!userRef.current || sessionTypeRef.current !== 'customer') return false;
    if (isFavorite(promotionId)) {
      await removeFavorite(promotionId);
      setFavorites((current) => current.filter((item) => item.id !== promotionId));
      return false;
    }
    const result = await addFavorite(promotionId);
    setFavorites((current) => [result.promotion, ...current.filter((item) => item.id !== result.promotion.id)]);
    return true;
  }, [isFavorite]);

  const value = useMemo(() => ({
    user,
    sessionType,
    isGuest,
    favorites,
    unreadCount,
    isFavorite,
    isRestoring,
    login,
    loginAsRetailer,
    register,
    logout,
    continueAsGuest,
    exitGuest,
    refreshUser,
    refreshUnreadCount,
    toggleFavorite,
  }), [user, sessionType, isGuest, favorites, unreadCount, isFavorite, isRestoring, login, loginAsRetailer, register, logout, continueAsGuest, exitGuest, refreshUser, refreshUnreadCount, toggleFavorite]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
