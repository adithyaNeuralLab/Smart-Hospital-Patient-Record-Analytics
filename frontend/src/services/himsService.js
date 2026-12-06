import apiClient from './apiClient';

// AI Suite (CDSS, Imaging, Chatbot)
export const analyzeCdssApi = (data) => apiClient.post('/ai/cdss/analyze', data);
export const analyzeImagingApi = (data) => apiClient.post('/ai/imaging/analyze', data);
export const sendChatbotMessageApi = (message) => apiClient.post('/ai/chatbot', { message });

// EHR Management & Sharing
export const getEhrDocumentsApi = (params) => apiClient.get('/ehr', { params });
export const createEhrDocumentApi = (data) => apiClient.post('/ehr', data);
export const shareEhrDocumentApi = (id, data) => apiClient.post(`/ehr/${id}/share`, data);
export const deleteEhrDocumentApi = (id) => apiClient.delete(`/ehr/${id}`);

// Pharmacy Management
export const getMedicinesApi = (params) => apiClient.get('/pharmacy/medicines', { params });
export const createMedicineApi = (data) => apiClient.post('/pharmacy/medicines', data);
export const updateMedicineApi = (id, data) => apiClient.put(`/pharmacy/medicines/${id}`, data);
export const getSuppliersApi = () => apiClient.get('/pharmacy/suppliers');
export const createSupplierApi = (data) => apiClient.post('/pharmacy/suppliers', data);
export const getPurchaseOrdersApi = () => apiClient.get('/pharmacy/purchase-orders');
export const createPurchaseOrderApi = (data) => apiClient.post('/pharmacy/purchase-orders', data);
export const receivePurchaseOrderApi = (id) => apiClient.post(`/pharmacy/purchase-orders/${id}/receive`);
export const dispenseMedicineApi = (data) => apiClient.post('/pharmacy/dispense', data);
export const getDispenseHistoryApi = () => apiClient.get('/pharmacy/dispense-history');

// Inpatient Ward & ICU Beds + Nursing Notes
export const getWardBedsApi = (params) => apiClient.get('/inpatient/beds', { params });
export const createWardBedApi = (data) => apiClient.post('/inpatient/beds', data);
export const updateWardBedApi = (id, data) => apiClient.put(`/inpatient/beds/${id}`, data);
export const addAdmissionNoteApi = (id, data) => apiClient.post(`/admissions/${id}/notes`, data);

// Appointment Availability
export const getDoctorAvailabilityApi = (params) => apiClient.get('/appointments/availability', { params });

// Emergency & Ambulance
export const getEmergencyCasesApi = () => apiClient.get('/emergency/cases');
export const createEmergencyCaseApi = (data) => apiClient.post('/emergency/cases', data);
export const updateEmergencyCaseApi = (id, data) => apiClient.put(`/emergency/cases/${id}`, data);
export const getAmbulancesApi = () => apiClient.get('/emergency/ambulances');
export const createAmbulanceApi = (data) => apiClient.post('/emergency/ambulances', data);
export const updateAmbulanceApi = (id, data) => apiClient.put(`/emergency/ambulances/${id}`, data);

// Staff & HR
export const getStaffRecordsApi = (params) => apiClient.get('/staff', { params });
export const createStaffRecordApi = (data) => apiClient.post('/staff', data);
export const updateStaffRecordApi = (id, data) => apiClient.put(`/staff/${id}`, data);
export const clockAttendanceApi = (id) => apiClient.post(`/staff/${id}/attendance`);
export const requestStaffLeaveApi = (id, data) => apiClient.post(`/staff/${id}/leave`, data);
export const reviewStaffLeaveApi = (id, leaveId, status) => apiClient.put(`/staff/${id}/leave/${leaveId}`, { status });

// Assets & Equipment
export const getAssetsApi = (params) => apiClient.get('/assets', { params });
export const createAssetApi = (data) => apiClient.post('/assets', data);
export const logAssetMaintenanceApi = (id, data) => apiClient.post(`/assets/${id}/maintenance`, data);

// Notifications, Feedback, Consents
export const getNotificationsApi = () => apiClient.get('/engagement/notifications');
export const createNotificationApi = (data) => apiClient.post('/engagement/notifications', data);
export const markNotificationReadApi = (id) => apiClient.put(`/engagement/notifications/${id}/read`);
export const getFeedbackApi = () => apiClient.get('/engagement/feedback');
export const createFeedbackApi = (data) => apiClient.post('/engagement/feedback', data);
export const resolveFeedbackApi = (id, data) => apiClient.put(`/engagement/feedback/${id}/resolve`, data);
export const getConsentsApi = (params) => apiClient.get('/engagement/consents', { params });
export const createConsentApi = (data) => apiClient.post('/engagement/consents', data);
export const toggleConsentApi = (id, granted) => apiClient.put(`/engagement/consents/${id}`, { granted });

// Branches & Inter-Hospital Referrals
export const getBranchesApi = () => apiClient.get('/network/branches');
export const createBranchApi = (data) => apiClient.post('/network/branches', data);
export const getReferralsApi = () => apiClient.get('/network/referrals');
export const createReferralApi = (data) => apiClient.post('/network/referrals', data);

// Predictive Analytics & Custom Report Builder
export const getPredictiveAnalyticsApi = () => apiClient.get('/analytics/predictive');
export const getReportMetadataApi = () => apiClient.get('/reports/metadata');
export const runCustomReportApi = (data) => apiClient.post('/reports/query', data);

// Auth 2FA / OTP / Sessions / Preferences
export const setup2faApi = () => apiClient.post('/auth/2fa/setup');
export const verify2faApi = (data) => apiClient.post('/auth/2fa/verify', data);
export const requestEmailOtpApi = () => apiClient.post('/auth/otp/request');
export const verifyEmailOtpApi = (otp) => apiClient.post('/auth/otp/verify', { otp });
export const getSessionsApi = () => apiClient.get('/auth/sessions');
export const revokeSessionApi = (id) => apiClient.delete(`/auth/sessions/${id}`);
export const updatePreferencesApi = (preferredLanguage) => apiClient.put('/auth/preferences', { preferredLanguage });

// System Metrics, Diagnostics, Encrypted Backup & Retention
export const getSystemMetricsApi = () => apiClient.get('/system/metrics');
export const getSystemDiagnosticsApi = () => apiClient.get('/system/diagnostics');
export const exportEncryptedBackupApi = () => apiClient.get('/system/backup');
export const restoreEncryptedBackupApi = (data) => apiClient.post('/system/restore', data);
export const runRetentionArchiveApi = (retentionDays) => apiClient.post('/system/retention', { retentionDays });
