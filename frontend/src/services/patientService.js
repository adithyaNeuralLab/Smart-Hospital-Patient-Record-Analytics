import apiClient from './apiClient';

export const getPatientsApi = (params) => apiClient.get('/patients', { params });
export const getPatientByIdApi = (id) => apiClient.get(`/patients/${id}`);
export const createPatientApi = (data) => apiClient.post('/patients', data);
export const updatePatientApi = (id, data) => apiClient.put(`/patients/${id}`, data);
export const deletePatientApi = (id) => apiClient.delete(`/patients/${id}`);
