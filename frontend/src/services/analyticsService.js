import apiClient from './apiClient';

export const getAnalyticsOverviewApi = (params) => apiClient.get('/analytics/overview', { params });
export const getAnalyticsDemographicsApi = (params) => apiClient.get('/analytics/demographics', { params });
export const getAnalyticsDiseasesApi = (params) => apiClient.get('/analytics/diseases', { params });
export const getAnalyticsAdmissionsApi = (params) => apiClient.get('/analytics/admissions', { params });
export const getAnalyticsLabsApi = (params) => apiClient.get('/analytics/labs', { params });
export const getAnalyticsTrendsApi = (params) => apiClient.get('/analytics/trends', { params });
export const getAnalyticsDepartmentsApi = (params) => apiClient.get('/analytics/departments', { params });
