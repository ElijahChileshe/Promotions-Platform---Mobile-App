import apiClient from './apiClient';

export async function getPublicFeed(limit = 20) {
  const { data } = await apiClient.get('/public/feed', { params: { limit } });
  return data.data.items ?? [];
}

export async function getCustomerFeed(limit = 20) {
  const { data } = await apiClient.get('/customer/feed', { params: { limit } });
  return data.data.items ?? [];
}
