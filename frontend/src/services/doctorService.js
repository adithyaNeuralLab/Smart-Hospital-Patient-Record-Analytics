import apiClient from './apiClient';

export const getDoctorsApi = (params) => apiClient.get('/doctors', { params });
export const getDoctorByIdApi = (id) => apiClient.get(`/doctors/${id}`);
export const createDoctorApi = (data) => apiClient.post('/doctors', data);
export const updateDoctorApi = (id, data) => apiClient.put(`/doctors/${id}`, data);
export const deleteDoctorApi = (id) => apiClient.delete(`/doctors/${id}`);
