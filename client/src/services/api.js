const BACKEND_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = BACKEND_URL ? `${BACKEND_URL}/api` : '/api';

const getToken = () => localStorage.getItem('token');

export const getFileUrl = (url) => {
  if (!url) return '#';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return BACKEND_URL ? `${BACKEND_URL}${url.startsWith('/') ? '' : '/'}${url}` : url;
};

export const getCertificateUrl = (cert) => {
  const stored = cert?.cloudinaryUrl || cert?.filePath || '';
  if (/^https?:\/\//i.test(stored)) return stored;
  if (cert?._id) return getFileUrl(`/api/generated-certificates/${cert._id}/pdf`);
  return getFileUrl(stored);
};

const request = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = { ...options.headers };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error('Cannot connect to server. Please check your network or server status.');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
};

export const authAPI = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),
};

export const certificateAPI = {
  getAll: () => request('/certificates'),
  getById: (id) => request(`/certificates/${id}`),
  create: (body) => request('/certificates', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/certificates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (id) => request(`/certificates/${id}`, { method: 'DELETE' }),
  getStats: () => request('/certificates/stats'),
};

export const aiAPI = {
  generateDesign: (prompt) =>
    request('/ai/generate-design', { method: 'POST', body: JSON.stringify({ prompt }) }),
};

export const studentAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/students/upload', { method: 'POST', body: formData });
  },
};

export const generateAPI = {
  generate: (body) => request('/generate', { method: 'POST', body: JSON.stringify(body) }),
  generateOne: (body) => request('/generate/single', { method: 'POST', body: JSON.stringify(body) }),
  getAll: (params = '') => request(`/generated-certificates${params}`),
};

export const emailAPI = {
  sendOne: (body) => request('/email/send', { method: 'POST', body: JSON.stringify(body) }),
  sendAll: (body) => request('/email/send-all', { method: 'POST', body: JSON.stringify(body) }),
  retry: (body) => request('/email/retry', { method: 'POST', body: JSON.stringify(body) }),
};
