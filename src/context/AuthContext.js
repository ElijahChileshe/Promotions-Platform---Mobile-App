import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as SecureStore from 'expo-secure-store';

import { setCustomerToken } from '../api/apiClient';
import {
  addFavorite,
  getCustomerMe,
  listFavorites,
  loginCustomer,
  registerCustomer,
  removeFavorite,
} from '../api/customerApi';

const TOKEN_KEY = 'customer_token';

const AuthContext = createContext({
  user: null,
  favorites: [],
  isFavorite: () => false,
  isRestoring: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => null,
  toggleFavorite: async () => false,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [isRestoring, setIsRestoring] = useState(true);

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

  async function applySession(result) {
    await SecureStore.setItemAsync(TOKEN_KEY, result.token);
    setCustomerToken(result.token);
    setUser(result.customer);
    await loadFavorites();
    return result.customer;
  }

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);

        if (!token) {
          return;
        }

        setCustomerToken(token);
        const customer = await getCustomerMe();

        if (!active) {
          return;
        }

        setUser(customer);
        await loadFavorites();
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
        setCustomerToken(null);
        if (active) {
          setUser(null);
          setFavorites([]);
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
  }, [loadFavorites]);

  const login = useCallback(
    async (payload) => {
      const result = await loginCustomer(payload);
      return applySession(result);
    },
    [loadFavorites],
  );

  const register = useCallback(
    async (payload) => {
      const result = await registerCustomer(payload);
      return applySession(result);
    },
    [loadFavorites],
  );

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    setCustomerToken(null);
    setUser(null);
    setFavorites([]);
  }, []);

  const refreshUser = useCallback(async () => {
    const customer = await getCustomerMe();
    setUser(customer);
    return customer;
  }, []);

  const isFavorite = useCallback(
    (promotionId) => favorites.some((item) => item.id === promotionId),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (promotionId) => {
      if (!user) {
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
    [user, isFavorite],
  );

  const value = useMemo(
    () => ({
      user,
      favorites,
      isFavorite,
      isRestoring,
      login,
      register,
      logout,
      refreshUser,
      toggleFavorite,
    }),
    [
      user,
      favorites,
      isFavorite,
      isRestoring,
      login,
      register,
      logout,
      refreshUser,
      toggleFavorite,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
