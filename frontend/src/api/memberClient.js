import axios from 'axios';

const memberApi = axios.create({
  baseURL: '/api',
});

memberApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('memberAccessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

memberApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('memberRefreshToken');

      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/member-refresh', { refreshToken });
          localStorage.setItem('memberAccessToken', data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return memberApi(originalRequest);
        } catch {
          localStorage.removeItem('memberAccessToken');
          localStorage.removeItem('memberRefreshToken');
          window.location.href = '/app/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default memberApi;
