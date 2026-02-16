import api from './axios';

export const getNotes = async (taskId) => {
  const res = await api.get(`/tasks/${taskId}/notes`);
  return res.data.data.notes;
};

export const createNote = async (taskId, text) => {
  const res = await api.post(`/tasks/${taskId}/notes`, { text });
  return res.data.data.note;
};
