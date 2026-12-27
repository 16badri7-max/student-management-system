import axios from 'axios';

const resolveApiUrl = () => {
  const rawUrl = import.meta.env.VITE_API_URL?.trim();
  if (rawUrl) {
    const cleaned = rawUrl.replace(/\/+$/, '');
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }
  if (import.meta.env.PROD) {
    console.error('VITE_API_URL is not configured for production.');
    return '/api';
  }
  return 'http://localhost:5000/api';
};

const API_URL = resolveApiUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url?.includes('/auth/login')) {
      localStorage.removeItem('sms_token');
      localStorage.removeItem('sms_user');
    }
    return Promise.reject(error);
  }
);

export default api;
