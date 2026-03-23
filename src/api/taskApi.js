import api from './axios';

export const getTasks = async (params = {}) => {
  const res = await api.get('/tasks', { params });
  return res.data.data.tasks;
};

export const getTask = async (id) => {
  const res = await api.get(`/tasks/${id}`);
  return res.data.data.task;
};

export const createTask = async (taskData) => {
  const res = await api.post('/tasks', taskData);
  return res.data.data.task;
};

export const updateTask = async (id, taskData) => {
  const res = await api.patch(`/tasks/${id}`, taskData);
  return res.data.data.task;
};

export const deleteTask = async (id) => {
  await api.delete(`/tasks/${id}`);
};

export const toggleSubtask = async (taskId, subtaskId) => {
  const res = await api.patch(`/tasks/${taskId}/subtasks/${subtaskId}`);
  return res.data.data.task;
};

export const updateSubtaskBoard = async (taskId, subtaskId, data) => {
  const res = await api.patch(`/tasks/${taskId}/subtasks/${subtaskId}/board`, data);
  return res.data.data.task;
};

export const updatePosition = async (taskId, x, y) => {
  const res = await api.patch(`/tasks/${taskId}/position`, { x, y });
  return res.data.data.task;
};

export const bulkUpdatePositions = async (positions) => {
  await api.post('/tasks/positions', { positions });
};

export const bulkUpdateGroupNames = async (taskIds, groupName) => {
  await api.post('/tasks/group-names', { taskIds, groupName });
};

export const addDependency = async (taskId, dependencyId) => {
  const res = await api.post(`/tasks/${taskId}/dependencies`, { dependencyId });
  return res.data.data.task;
};

export const removeDependency = async (taskId, depId) => {
  const res = await api.delete(`/tasks/${taskId}/dependencies/${depId}`);
  return res.data.data.task;
};
