import apiClient from './apiClient';

export const getAppointmentsApi = (params) => apiClient.get('/appointments', { params });
export const createAppointmentApi = (data) => apiClient.post('/appointments', data);
export const updateAppointmentApi = (id, data) => apiClient.put(`/appointments/${id}`, data);
export const deleteAppointmentApi = (id) => apiClient.delete(`/appointments/${id}`);
