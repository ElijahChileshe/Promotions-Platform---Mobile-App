import React, { useEffect } from 'react';
import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { configureNotificationHandler } from './src/utils/pushNotifications';
import AppNavigator from './src/navigation/AppNavigator';

// Keep the branded splash (logo + app name) visible until the saved
// theme and session have been restored, then reveal the app.
SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotificationHandler();

function handleNotificationResponse(navigationRef, response) {
  const data = response?.notification?.request?.content?.data ?? {};

  if (!navigationRef.isReady()) {
    return;
  }

  if (data.type === 'chat_message' && data.conversationId) {
    navigationRef.navigate('Conversation', { conversationId: data.conversationId, title: 'Message' });
    return;
  }

  if (data.screen === 'Notifications' || data.type === 'digest') {
    navigationRef.navigate('Notifications');
  } else if (data.promotionId) {
    navigationRef.navigate('PromotionDetails', { id: data.promotionId });
  }
}

function Shell() {
  const { isDark, isRestoring: themeRestoring } = useTheme();
  const { isRestoring: authRestoring } = useAuth();
  const navigationRef = useNavigationContainerRef();

  useEffect(() => {
    if (!themeRestoring && !authRestoring) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [themeRestoring, authRestoring]);

  // Taps on push notifications (foreground responses, background taps,
  // and cold-start launches) open the relevant in-app destination.
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => handleNotificationResponse(navigationRef, response),
    );

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          handleNotificationResponse(navigationRef, response);
        }
      })
      .catch(() => {});

    return () => subscription.remove();
  }, [navigationRef]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer ref={navigationRef}>
        <AppNavigator />
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <Shell />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
