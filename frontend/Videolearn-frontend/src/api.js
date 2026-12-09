import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const importVideo = async (url) => {
  const response = await api.post('/videos/import', { url });
  return response.data;
};

export const listVideos = async () => {
  const response = await api.get('/videos');
  return response.data;
};

export const getVideoStatus = async (videoId) => {
  const response = await api.get(`/videos/${videoId}/status`);
  return response.data;
};

export const getVideoDetail = async (videoId) => {
  const response = await api.get(`/videos/${videoId}`);
  return response.data;
};

export const deleteVideo = async (videoId) => {
  const response = await api.delete(`/videos/${videoId}`);
  return response.data;
};

export const reanalyzeVideo = async (videoId) => {
  const response = await api.post(`/videos/${videoId}/reanalyze`);
  return response.data;
};

export const queryChat = async (videoId, question, persona = 'default', history = null) => {
  const payload = { video_id: videoId, question, persona };
  if (history && history.length > 0) {
    payload.history = history;
  }
  const response = await api.post('/chat/query', payload);
  return response.data;
};

export const searchVectors = async (query, videoId = null) => {
  const params = { q: query };
  if (videoId) params.video_id = videoId;
  const response = await api.get('/search', { params });
  return response.data;
};

export const getExportUrl = (videoId, format = 'markdown') => {
  return `${API_BASE_URL}/export/${videoId}?format=${format}`;
};
