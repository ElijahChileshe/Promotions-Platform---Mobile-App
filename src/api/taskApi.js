import apiClient from './apiClient';

export async function listTasks(params = {}) {
  const { data } = await apiClient.get('/business/tasks', { params });
  return data.data;
}

export async function getTask(id) {
  const { data } = await apiClient.get(`/business/tasks/${id}`);
  return data.data.task;
}

export async function createTask(payload) {
  const { data } = await apiClient.post('/business/tasks', payload);
  return data.data.task;
}

export async function updateTask(id, payload) {
  const { data } = await apiClient.patch(`/business/tasks/${id}`, payload);
  return data.data.task;
}

export async function updateTaskStatus(id, status) {
  const { data } = await apiClient.patch(`/business/tasks/${id}/status`, { status });
  return data.data.task;
}

export async function addTaskComment(id, body) {
  const { data } = await apiClient.post(`/business/tasks/${id}/comments`, { body });
  return data.data.comment;
}
