import apiClient from './apiClient';

export async function registerCustomer(payload) {
  const { data } = await apiClient.post('/customer/auth/register', payload);
  return data.data;
}

export async function loginCustomer(payload) {
  const { data } = await apiClient.post('/customer/auth/login', payload);
  return data.data;
}

export async function getCustomerMe() {
  const { data } = await apiClient.get('/customer/auth/me');
  return data.data.customer;
}

export async function updateCustomerMe(payload) {
  const { data } = await apiClient.patch('/customer/auth/me', payload);
  return data.data.customer;
}

export async function listFavorites() {
  const { data } = await apiClient.get('/customer/favorites');
  return data.data.favorites;
}

export async function addFavorite(promotionId) {
  const { data } = await apiClient.post('/customer/favorites', { promotionId });
  return data.data;
}

export async function removeFavorite(promotionId) {
  await apiClient.delete(`/customer/favorites/${promotionId}`);
}
