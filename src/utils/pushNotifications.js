import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

import { registerPushToken } from '../api/notificationApi';

let handlerConfigured = false;

/** Show incoming promotion pushes as banners even in the foreground. */
export function configureNotificationHandler() {
  if (handlerConfigured) {
    return;
  }
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync('promotions-high', {
    name: 'Promotions',
    description: 'New promotions matching your interests',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#059669',
  });
}

/** True when running inside Expo Go, which cannot receive remote pushes. */
export function isExpoGo() {
  return String(Constants.executionEnvironment) === 'storeClient';
}

export async function getPushPermissionStatus() {
  if (!Device.isDevice) {
    return { status: 'unsupported', granted: false };
  }

  const result = await Notifications.getPermissionsAsync();
  return { status: result.status, granted: result.status === 'granted' };
}

async function fetchAndRegisterToken() {
  await ensureAndroidChannel();

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  let token;
  let expoFallbackToken = null;

  if (Platform.OS === 'android') {
    // Prefer the raw FCM device token: the backend sends Android pushes
    // directly via FCM HTTP v1. Also register an Expo push token when
    // available as a fallback for environments where server-side FCM is
    // not configured or mismatched.
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      token = deviceToken.data;
    } catch (deviceError) {
      console.warn('FCM token fetch failed, trying Expo token:', deviceError?.message);
    }

    try {
      const expo = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      );
      expoFallbackToken = expo.data;
      if (!token) token = expoFallbackToken;
    } catch (expoError) {
      if (!token) {
        throw new Error(
          'Push notifications are not set up for this build yet (missing Firebase configuration — google-services.json). See “Push setup (Firebase)” in the mobile app README.',
        );
      }
      console.warn('Expo fallback token unavailable:', expoError?.message);
    }
  } else {
    try {
      ({ data: token } = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      ));
    } catch {
      throw new Error(
        'Push notifications are not set up for this build yet (missing Firebase configuration — google-services.json). See “Push setup (Firebase)” in the mobile app README.',
      );
    }
  }

  await registerPushToken({
    expoPushToken: token,
    platform: Platform.OS,
    deviceName: Device.deviceName ?? Device.modelName ?? null,
  });

  // Register Expo fallback token too (Android) so backend can fall back when
  // direct FCM is unavailable/misconfigured. Delivery dedupes by preference.
  if (Platform.OS === 'android' && expoFallbackToken && expoFallbackToken !== token) {
    try {
      await registerPushToken({
        expoPushToken: expoFallbackToken,
        platform: Platform.OS,
        deviceName: Device.deviceName ?? Device.modelName ?? null,
      });
    } catch (error) {
      console.warn('Expo fallback token registration failed:', error?.message);
    }
  }

  return token;
}

/**
 * If permission was already granted (e.g. on a later launch), silently
 * refresh this device's token with the backend. Never prompts.
 */
export async function registerPushTokenIfPermitted() {
  try {
    if (!Device.isDevice) {
      return null;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    return await fetchAndRegisterToken();
  } catch (error) {
    console.warn('Push token registration failed:', error?.message);
    return null;
  }
}

/**
 * Ask the user for permission (the UI explains why first) and, when
 * granted, register the device token with the backend.
 */
export async function requestPushPermissionAndRegister() {
  if (!Device.isDevice) {
    throw new Error(
      'Push notifications need a real phone — they are not available in simulators or in Expo Go on Android. Use a development build on a physical device.',
    );
  }

  if (String(Constants.executionEnvironment) === 'storeClient') {
    throw new Error(
      'Remote push is not available in Expo Go. Install the development-build APK (see README §2B), open it with Metro running, then enable notifications again.',
    );
  }

  await ensureAndroidChannel();

  let { status } = await Notifications.getPermissionsAsync();

  if (status !== 'granted') {
    const request = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowProvisional: false,
      },
    });
    status = request.status;
  }

  if (status !== 'granted') {
    return { granted: false, token: null };
  }

  const token = await fetchAndRegisterToken();
  return { granted: true, token };
}
