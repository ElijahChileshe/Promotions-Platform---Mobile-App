import apiClient from './apiClient';

export async function listBusinesses(params = {}) {
  const { data } = await apiClient.get('/public/businesses', { params });
  return data.data;
}

export async function getBusiness(id) {
  const { data } = await apiClient.get(`/public/businesses/${id}`);
  return data.data;
}
