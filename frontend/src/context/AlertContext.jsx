import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { alertsService } from '../services/alertsService';

const AlertContext = createContext(null);

export function AlertProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const [alertsIsMock, setAlertsIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshAlerts = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await alertsService.list({ page_size: 50, ...params });
      setAlerts(data?.results || []);
      setAlertsIsMock(Boolean(data?.is_mock));
      return data;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load alerts.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAlerts();
  }, [refreshAlerts]);

  const acknowledgeAlert = useCallback(async (id, note = '') => {
    const updated = await alertsService.acknowledge(id, note);
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, ...updated, status: updated?.status || 'acknowledged' } : a
      )
    );
    return updated;
  }, []);

  const resolveAlert = useCallback(async (id, note = '') => {
    const updated = await alertsService.resolve(id, note);
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, ...updated, status: updated?.status || 'resolved' } : a
      )
    );
    return updated;
  }, []);

  const activeCount = alerts.filter((a) => a.status === 'active').length;

  return (
    <AlertContext.Provider
      value={{
        alerts,
        alertsIsMock,
        loading,
        error,
        activeCount,
        refreshAlerts,
        acknowledgeAlert,
        resolveAlert,
      }}
    >
      {children}
    </AlertContext.Provider>
  );
}

export function useAlerts() {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    throw new Error('useAlerts must be used within AlertProvider');
  }
  return ctx;
}
