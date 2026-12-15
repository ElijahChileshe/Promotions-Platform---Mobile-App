import apiClient from './apiClient';

export async function listProducts(params = {}) {
  const { data } = await apiClient.get('/public/products', { params });
  return data.data;
}

export async function getProduct(id) {
  const { data } = await apiClient.get(`/public/products/${id}`);
  return data.data.product;
}
