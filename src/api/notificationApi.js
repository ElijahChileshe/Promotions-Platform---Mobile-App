import apiClient from './apiClient';

export async function getNotificationPreferences() {
  const { data } = await apiClient.get('/customer/notification-preferences');
  return data.data.preferences;
}

export async function updateNotificationPreferences(payload) {
  const { data } = await apiClient.put(
    '/customer/notification-preferences',
    payload,
  );
  return data.data.preferences;
}

export async function registerPushToken(payload) {
  const { data } = await apiClient.post('/customer/push-tokens', payload);
  return data.data.pushToken;
}

export async function listPushTokens() {
  const { data } = await apiClient.get('/customer/push-tokens');
  return data.data.pushTokens;
}

export async function deletePushToken(id) {
  await apiClient.delete(`/customer/push-tokens/${id}`);
}

export async function listNotifications(params = {}) {
  const { data } = await apiClient.get('/customer/notifications', { params });
  return data.data;
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.patch(`/customer/notifications/${id}/read`);
  return data.data.notification;
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch('/customer/notifications/read-all');
  return data.data;
}
