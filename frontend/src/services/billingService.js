import apiClient from './apiClient';

export const getInvoicesApi = (params) => apiClient.get('/billing', { params });
export const createInvoiceApi = (data) => apiClient.post('/billing', data);
export const updateInvoiceApi = (id, data) => apiClient.put(`/billing/${id}`, data);
export const deleteInvoiceApi = (id) => apiClient.delete(`/billing/${id}`);
