import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const USE_MOCK_FALLBACK =
  String(import.meta.env.VITE_USE_MOCK_FALLBACK ?? 'true').toLowerCase() === 'true';

export const AUTH_STORAGE_KEY = 'jalnetra_auth_session_v1';
export const AUTH_EXPIRED_EVENT = 'jalnetra:auth-expired';

const isVitestRuntime = () =>
  (Boolean(import.meta.env.VITEST) || import.meta.env.MODE === 'test') &&
  !globalThis.__JALNETRA_TEST_LIVE_API__;

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

let currentDataSourceState = {
  mode: isVitestRuntime() ? 'mock_api' : 'connecting',
  backendReachable: isVitestRuntime() ? false : null,
  fallbackReason: null,
  isMock: isVitestRuntime(),
};

const listeners = new Set();

function publishDataSourceState(nextPartial) {
  currentDataSourceState = { ...currentDataSourceState, ...nextPartial };
  listeners.forEach((cb) => {
    try {
      cb(currentDataSourceState);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function getDataSourceStatus() {
  return currentDataSourceState;
}

export function subscribeDataSourceStatus(callback) {
  listeners.add(callback);
  callback(currentDataSourceState);
  return () => listeners.delete(callback);
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.access && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${session.access}`;
  }
  return config;
});

let refreshPromise = null;

function isAuthLifecycleUrl(url = '') {
  return (
    url.includes('/auth/login/') ||
    url.includes('/auth/refresh/') ||
    url.includes('/auth/register/')
  );
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status ?? 0;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthLifecycleUrl(originalRequest.url || '')
    ) {
      const session = getStoredSession();
      if (session?.refresh) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${API_BASE_URL}/auth/refresh/`, { refresh: session.refresh })
              .finally(() => {
                refreshPromise = null;
              });
          }
          const refreshRes = await refreshPromise;
          const nextAccess = refreshRes?.data?.access;
          const nextRefresh = refreshRes?.data?.refresh || session.refresh;
          if (nextAccess) {
            setStoredSession({
              ...session,
              access: nextAccess,
              refresh: nextRefresh,
            });
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
            return apiClient(originalRequest);
          }
        } catch {
          clearStoredSession();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
          }
        }
      } else if (session?.access) {
        clearStoredSession();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        }
      }
    }

    const normalized = {
      status,
      code: error?.response?.data?.error?.code || 'network_error',
      message:
        error?.response?.data?.error?.message ||
        error?.response?.data?.detail ||
        error?.message ||
        'Network error while contacting JALNETRA API.',
      details: error?.response?.data?.error?.details || error?.response?.data || null,
    };
    return Promise.reject(normalized);
  }
);

function attachMeta(payload, extraMeta) {
  if (payload && typeof payload === 'object' && !Array.isArray(payload) && !(payload instanceof Blob)) {
    return { ...payload, ...extraMeta };
  }
  return payload;
}

export async function requestWithMockFallback(requestFn, mockFn) {
  if (isVitestRuntime()) {
    const mockData = await mockFn();
    publishDataSourceState({
      mode: 'mock_api',
      backendReachable: false,
      fallbackReason: 'vitest_offline_harness',
      isMock: true,
    });
    return attachMeta(mockData, { _fallback_active: true, _fallback_reason: 'vitest_offline_harness' });
  }

  try {
    const response = await requestFn();
    const data = response?.data;
    const payloadIsMock = Boolean(data && typeof data === 'object' && data.is_mock === true);
    publishDataSourceState({
      mode: payloadIsMock ? 'mock_api' : 'live',
      backendReachable: true,
      fallbackReason: null,
      isMock: payloadIsMock,
    });
    return attachMeta(data, { _fallback_active: false, _fallback_reason: null });
  } catch (err) {
    const status = err?.status ?? 0;
    const isOfflineOrGatewayDown = status === 0 || status === 502 || status === 503 || status === 504;

    if (USE_MOCK_FALLBACK && isOfflineOrGatewayDown && typeof mockFn === 'function') {
      const reason = err?.message || 'Backend API unreachable — displaying explicit offline mock fallback.';
      const mockData = await mockFn();
      publishDataSourceState({
        mode: 'offline_fallback',
        backendReachable: false,
        fallbackReason: reason,
        isMock: true,
      });
      return attachMeta(mockData, {
        is_mock: true,
        _fallback_active: true,
        _fallback_reason: reason,
      });
    }

    publishDataSourceState({
      mode: 'error',
      backendReachable: status > 0,
      fallbackReason: err?.message || 'API request failed.',
    });
    throw err;
  }
}

export default apiClient;
