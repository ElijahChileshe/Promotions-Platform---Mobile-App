import apiClient from './apiClient';

export async function getBusinessProfile() {
  const { data } = await apiClient.get('/business/profile');
  return data.data.business;
}

export async function getBusinessAnalytics() {
  const { data } = await apiClient.get('/business/analytics');
  return data.data;
}

export async function listTeamMembers() {
  const { data } = await apiClient.get('/business/team');
  return data.data.members ?? data.data.team ?? [];
}

export async function listPromotions(params = {}) {
  const { data } = await apiClient.get('/promotions', { params });
  return data.data;
}

export async function getPromotion(id) {
  const { data } = await apiClient.get(`/promotions/${id}`);
  return data.data.promotion;
}

export async function updatePromotionStatus(id, status) {
  const { data } = await apiClient.patch(`/promotions/${id}/status`, { status });
  return data.data.promotion;
}
