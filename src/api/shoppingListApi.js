import apiClient from './apiClient';

export async function listShoppingLists() {
  const { data } = await apiClient.get('/customer/shopping-lists');
  return data.data.lists;
}

export async function getShoppingList(id) {
  const { data } = await apiClient.get(`/customer/shopping-lists/${id}`);
  return data.data.list;
}

export async function createShoppingList(payload) {
  const { data } = await apiClient.post('/customer/shopping-lists', payload);
  return data.data.list;
}

export async function updateShoppingList(id, payload) {
  const { data } = await apiClient.patch(`/customer/shopping-lists/${id}`, payload);
  return data.data.list;
}

export async function deleteShoppingList(id) {
  await apiClient.delete(`/customer/shopping-lists/${id}`);
}

export async function duplicateShoppingList(id) {
  const { data } = await apiClient.post(`/customer/shopping-lists/${id}/duplicate`);
  return data.data.list;
}

export async function addShoppingListItem(listId, payload) {
  const { data } = await apiClient.post(`/customer/shopping-lists/${listId}/items`, payload);
  return data.data.list;
}

export async function updateShoppingListItem(listId, itemId, payload) {
  const { data } = await apiClient.patch(`/customer/shopping-lists/${listId}/items/${itemId}`, payload);
  return data.data.list;
}

export async function removeShoppingListItem(listId, itemId) {
  const { data } = await apiClient.delete(`/customer/shopping-lists/${listId}/items/${itemId}`);
  return data.data.list;
}

export async function getShoppingListItemOffers(listId, itemId) {
  const { data } = await apiClient.get(`/customer/shopping-lists/${listId}/items/${itemId}/offers`);
  return data.data;
}
