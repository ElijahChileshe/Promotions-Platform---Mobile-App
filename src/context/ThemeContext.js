import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { DARK_COLORS, LIGHT_COLORS } from '../constants/theme';

const STORAGE_KEY = 'theme-preference';

const ThemeContext = createContext({
  colors: LIGHT_COLORS,
  mode: 'light',
  preference: 'system',
  isDark: false,
  setPreference: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  // Default to light: dark surfaces only appear when the user opts in.
  const [preference, setPreferenceState] = useState('light');
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setPreferenceState(saved);
        }
      })
      .catch(() => {})
      .finally(() => setIsRestoring(false));
  }, []);

  const setPreference = useCallback((next) => {
    setPreferenceState(next);
    SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {});
  }, []);

  const mode =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;
  const isDark = mode === 'dark';

  const toggleTheme = useCallback(() => {
    setPreference(isDark ? 'light' : 'dark');
  }, [isDark, setPreference]);

  const value = useMemo(
    () => ({
      colors: isDark ? DARK_COLORS : LIGHT_COLORS,
      mode,
      preference,
      isDark,
      isRestoring,
      setPreference,
      toggleTheme,
    }),
    [isDark, mode, preference, isRestoring, setPreference, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
