import apiClient from './apiClient';

export async function listPromotions(params = {}) {
  const { data } = await apiClient.get('/public/promotions', { params });
  return data.data;
}

export async function getPromotion(id) {
  const { data } = await apiClient.get(`/public/promotions/${id}`);
  return data.data.promotion;
}
