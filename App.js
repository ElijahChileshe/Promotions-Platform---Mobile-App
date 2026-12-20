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

// Surface full stacks in Metro/logcat while debugging runtime issues.
try {
  const originalHandler = global.ErrorUtils?.getGlobalHandler?.();
  global.ErrorUtils?.setGlobalHandler?.((error, isFatal) => {
    console.error('GLOBAL_ERROR', error?.stack || error?.message || String(error), 'isFatal=', isFatal);
    originalHandler?.(error, isFatal);
  });
} catch {}
try {
  const tracking = global.HermesInternal?.hasPromise?.() ? global.HermesInternal?.enablePromiseRejectionTracker : null;
  if (typeof global.HermesInternal?.enablePromiseRejectionTracker === 'function') {
    global.HermesInternal.enablePromiseRejectionTracker({
      allRejections: true,
      onUnhandled: (id, error) => {
        console.error('UNHANDLED_REJECTION', id, error?.stack || error?.message || String(error));
      },
      onHandled: () => {},
    });
  }
} catch {}

// Hermes/runtime compatibility: some device runtimes lack Promise.allSettled.
if (typeof Promise.allSettled !== 'function') {
  Promise.allSettled = function allSettled(promises) {
    return Promise.all(
      Array.from(promises, (promise) =>
        Promise.resolve(promise).then(
          (value) => ({ status: 'fulfilled', value }),
          (reason) => ({ status: 'rejected', reason }),
        ),
      ),
    );
  };
}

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
