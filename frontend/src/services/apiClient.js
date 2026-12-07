import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const USE_MOCK_FALLBACK =
  String(import.meta.env.VITE_USE_MOCK_FALLBACK ?? 'true').toLowerCase() === 'true';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = {
      status: error?.response?.status ?? 0,
      message:
        error?.response?.data?.error?.message ||
        error?.message ||
        'Network error while contacting JALNETRA API.',
      details: error?.response?.data?.error?.details || null,
    };
    return Promise.reject(normalized);
  }
);

/**
 * Executes a live backend request and falls back to the Phase 2 mock adapter
 * only when USE_MOCK_FALLBACK is enabled (Django backend is Phase 3).
 */
export async function requestWithMockFallback(requestFn, mockFn) {
  if (USE_MOCK_FALLBACK) {
    return mockFn();
  }
  try {
    const response = await requestFn();
    return response.data;
  } catch (err) {
    throw err;
  }
}

export default apiClient;

