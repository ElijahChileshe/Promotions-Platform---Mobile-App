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

  await Notifications.setNotificationChannelAsync('promotions', {
    name: 'Promotions',
    description: 'New promotions matching your interests',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#059669',
  });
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

  const { data: token } = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

  await registerPushToken({
    expoPushToken: token,
    platform: Platform.OS,
    deviceName: Device.deviceName ?? Device.modelName ?? null,
  });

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
  } catch {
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
