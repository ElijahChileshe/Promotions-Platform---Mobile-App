import { io } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';

const baseURL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5000/api/v1';
const SOCKET_URL = baseURL.replace(/\/api\/v1\/?$/, '');
const TOKEN_KEY = 'customer_token';

export async function createRealtimeSocket() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!token) return null;
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
}
