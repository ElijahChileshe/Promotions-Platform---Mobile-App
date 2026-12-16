import apiClient from './apiClient';

export async function followBusiness(businessId) {
  const { data } = await apiClient.post('/customer/follows', { businessId });
  return data.data;
}

export async function unfollowBusiness(businessId) {
  const { data } = await apiClient.delete(`/customer/follows/${businessId}`);
  return data.data;
}

export async function getFollowStatus(businessId) {
  const { data } = await apiClient.get(`/customer/follows/${businessId}`);
  return data.data;
}

export async function listFollowedBusinesses() {
  const { data } = await apiClient.get('/customer/follows');
  return data.data.businesses ?? [];
}
