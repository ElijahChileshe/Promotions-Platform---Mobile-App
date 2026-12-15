import axios from 'axios';

/**
 * Central API client for the existing Promotions Platform Express backend.
 * The mobile app has no backend of its own, so every screen talks to the
 * same /api/v1 API the web apps use.
 *
 * Configure with EXPO_PUBLIC_API_URL (see .env.example):
 * - Android emulator: http://10.0.2.2:5000/api/v1
 * - Physical phone:   http://<your-computer-LAN-IP>:5000/api/v1
 * - Production:       https://<deployed-host>/api/v1
 */
const baseURL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5000/api/v1';

export const API_ORIGIN = baseURL.replace(/\/api\/v1\/?$/, '');

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

/** Attach/detach the customer session token (managed by AuthContext). */
export function setCustomerToken(token) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function getApiErrorMessage(error, fallback) {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long. Please check your connection and try again.';
  }

  if (error?.message === 'Network Error') {
    return `Cannot reach the promotions server at ${baseURL}. Make sure the backend is running, this phone and the computer are on the same Wi-Fi, and ports 5000/8081 are allowed through the firewall.`;
  }

  return fallback;
}

export default apiClient;
