import apiClient from './apiClient';

export async function getCategories() {
  const { data } = await apiClient.get('/public/categories');
  return data.data.categories;
}

export async function getBranches(params = {}) {
  const { data } = await apiClient.get('/public/branches', { params });
  return data.data;
}
