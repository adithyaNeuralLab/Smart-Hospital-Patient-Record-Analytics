import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 20000,
});

apiClient.interceptors.request.use(
  (config) => {
    try {
      const user = JSON.parse(localStorage.getItem('smart_hospital_user') || 'null');
      if (user?.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {}
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest?._retry) {
      const url = originalRequest?.url || '';
      const isAuthCheck = url.includes('/auth/login') || url.includes('/auth/password') || url.includes('/auth/refresh');
      if (!isAuthCheck) {
        try {
          const saved = JSON.parse(localStorage.getItem('smart_hospital_user') || 'null');
          if (saved?.refreshToken) {
            originalRequest._retry = true;
            const res = await axios.post('/api/auth/refresh', { refreshToken: saved.refreshToken });
            const updated = { ...saved, token: res.data.token, refreshToken: res.data.refreshToken };
            localStorage.setItem('smart_hospital_user', JSON.stringify(updated));
            originalRequest.headers.Authorization = `Bearer ${res.data.token}`;
            return apiClient(originalRequest);
          }
        } catch {
          // Refresh failed; fall through to logout redirect
        }
        localStorage.removeItem('smart_hospital_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
