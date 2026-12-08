import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { alertsService } from '../services/alertsService';

const AlertContext = createContext(null);

export function AlertProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const [alertsIsMock, setAlertsIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await alertsService.list();
      setAlerts(data?.results || []);
      setAlertsIsMock(Boolean(data?.is_mock));
    } catch (err) {
      setError(err?.message || 'Unable to load alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAlerts();
  }, [refreshAlerts]);

  const acknowledgeAlert = useCallback(async (id) => {
    const updated = await alertsService.acknowledge(id);
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updated, status: updated?.status || 'acknowledged' } : a))
    );
  }, []);

  const resolveAlert = useCallback(async (id) => {
    const updated = await alertsService.resolve(id);
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updated, status: updated?.status || 'resolved' } : a))
    );
  }, []);

  const activeCount = alerts.filter((a) => a.status === 'active').length;

  return (
    <AlertContext.Provider
      value={{
        alerts,
        alertsIsMock,
        activeCount,
        loading,
        error,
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
    throw new Error('useAlerts must be used inside AlertProvider');
  }
  return ctx;
}
