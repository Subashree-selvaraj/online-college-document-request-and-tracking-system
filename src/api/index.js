import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create axios instance with base URL
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token in headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      // Set token in x-auth-token header as expected by backend
      config.headers['x-auth-token'] = token;
      
      // Also set Authorization header for compatibility
      if (!config.headers['Authorization']) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/users/me'),
};

// Document requests API calls
export const requestsAPI = {
  // Student endpoints
  createRequest: (requestData) => api.post('/requests', requestData),
  getStudentRequests: (studentId) => api.get(`/requests/student/${studentId}`),
  
  // Admin endpoints
  getAllRequests: () => api.get('/requests'),
  updateRequestStatus: (requestId, statusData) => api.put(`/requests/${requestId}/status`, statusData),
  uploadDocument: (requestId, documentData) => api.put(`/requests/${requestId}/upload`, documentData),
};

// Documents API calls
export const documentsAPI = {
  getDocumentTypes: () => api.get('/documents'),
};

// User management API calls (admin only)
export const userAPI = {
  getAllUsers: () => api.get('/users'),
  updateUserEligibility: (userId, eligibilityData) => api.put(`/users/${userId}/eligibility`, eligibilityData),
};

export default api;