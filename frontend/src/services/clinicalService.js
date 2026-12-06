import apiClient from './apiClient';

// Medical Records
export const getMedicalRecordsApi = (params) => apiClient.get('/medical-records', { params });
export const createMedicalRecordApi = (data) => apiClient.post('/medical-records', data);
export const updateMedicalRecordApi = (id, data) => apiClient.put(`/medical-records/${id}`, data);
export const deleteMedicalRecordApi = (id) => apiClient.delete(`/medical-records/${id}`);

// Lab Results
export const getLabResultsApi = (params) => apiClient.get('/labs', { params });
export const createLabResultApi = (data) => apiClient.post('/labs', data);
export const updateLabResultApi = (id, data) => apiClient.put(`/labs/${id}`, data);
export const deleteLabResultApi = (id) => apiClient.delete(`/labs/${id}`);

// Admissions
export const getAdmissionsApi = (params) => apiClient.get('/admissions', { params });
export const createAdmissionApi = (data) => apiClient.post('/admissions', data);
export const updateAdmissionApi = (id, data) => apiClient.put(`/admissions/${id}`, data);
export const deleteAdmissionApi = (id) => apiClient.delete(`/admissions/${id}`);

// Prescriptions
export const getPrescriptionsApi = (params) => apiClient.get('/prescriptions', { params });
export const createPrescriptionApi = (data) => apiClient.post('/prescriptions', data);
export const updatePrescriptionApi = (id, data) => apiClient.put(`/prescriptions/${id}`, data);
export const deletePrescriptionApi = (id) => apiClient.delete(`/prescriptions/${id}`);
