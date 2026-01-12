import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000, // 5 minutes for large cache scans
  headers: {
    'Content-Type': 'application/json',
  },
});

export const storageAPI = {
  getCurrentStorage: () => api.get('/storage/current'),
  getStorageHistory: (limit = 100) => api.get(`/storage/history?limit=${limit}`),
  getSystemStats: () => api.get('/storage/stats'),
  getFolderBreakdown: () => api.get('/storage/folder-breakdown'),
  getInsights: (hours = 24) => api.get(`/storage/insights?hours=${hours}`),
  getExternalDrives: () => api.get('/storage/external-drives'),
  getCloudStorage: () => api.get('/storage/cloud-storage'),
  getFileTypes: () => api.get('/storage/file-types'),
};

export const cacheAPI = {
  scanCache: () => api.get('/cache/scan?analyze=false'),
  getScanProgress: () => api.get('/cache/progress'),
  listCache: (category = null) => api.get('/cache/list', { params: { category } }),
  cleanupCache: (fileIds, force = false) => api.post('/cache/cleanup', { file_ids: fileIds, force }),
  getLargeFiles: (minSizeGb = 1.0) => api.get(`/cache/large-files?min_size_gb=${minSizeGb}`),
  getCategories: () => api.get('/cache/categories'),
};

export default api;
