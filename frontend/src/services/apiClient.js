import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/**
 * Controls ONLY whether network/offline failures may fall back to Phase 2 mock fixtures.
 * Live Django API endpoints are ALWAYS attempted first in browser runtime.
 */
export const USE_MOCK_FALLBACK =
  String(import.meta.env.VITE_USE_MOCK_FALLBACK ?? 'true').toLowerCase() === 'true';

const isVitestRuntime = () =>
  (Boolean(import.meta.env.VITEST) || import.meta.env.MODE === 'test') &&
  !globalThis.__JALNETRA_TEST_LIVE_API__;

let currentDataSourceState = {
  mode: isVitestRuntime() ? 'mock_api' : 'connecting', // 'connecting' | 'live' | 'mock_api' | 'offline_fallback' | 'error'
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

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = {
      status: error?.response?.status ?? 0,
      code: error?.response?.data?.error?.code || 'network_error',
      message:
        error?.response?.data?.error?.message ||
        error?.message ||
        'Network error while contacting JALNETRA API.',
      details: error?.response?.data?.error?.details || null,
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

/**
 * API-first transport helper:
 * 1. Always attempts live Django REST API first in browser execution.
 * 2. Never substitutes mock data on 4xx client/domain errors (400/401/403/404/422) or when fallback is disabled.
 * 3. Falls back explicitly to mockFn ONLY on network/offline unavailability when USE_MOCK_FALLBACK=true (or in Vitest unit tests).
 */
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
