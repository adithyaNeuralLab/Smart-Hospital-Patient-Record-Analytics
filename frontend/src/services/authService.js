import apiClient from './apiClient';

export const loginApi = (credentials) => apiClient.post('/auth/login', credentials);
export const registerApi = (userData) => apiClient.post('/auth/register', userData);
export const getMeApi = () => apiClient.get('/auth/me');
export const changePasswordApi = (payload) => apiClient.put('/auth/password', payload);
export const getStaffUsersApi = () => apiClient.get('/auth/staff');
export const createStaffUserApi = (payload) => apiClient.post('/auth/staff', payload);
export const getHealthApi = () => apiClient.get('/health');
