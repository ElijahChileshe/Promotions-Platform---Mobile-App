import apiClient from './apiClient';

export async function listConversations() {
  const { data } = await apiClient.get('/customer/conversations');
  return data.data.conversations;
}

export async function getOrCreateConversation({ businessId, productId }) {
  const { data } = await apiClient.post('/customer/conversations', { businessId, productId: productId ?? undefined });
  return data.data.conversation;
}

export async function getConversation(id) {
  const { data } = await apiClient.get(`/customer/conversations/${id}`);
  return data.data.conversation;
}

export async function sendMessage(conversationId, content) {
  const { data } = await apiClient.post(`/customer/conversations/${conversationId}/messages`, { content });
  return data.data.message;
}

export async function markConversationRead(conversationId) {
  await apiClient.patch(`/customer/conversations/${conversationId}/read`);
}
