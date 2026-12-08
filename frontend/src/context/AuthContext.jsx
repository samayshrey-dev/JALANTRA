import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  clearStoredSession,
  getStoredSession,
} from '../services/apiClient';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

const isVitest = () =>
  (Boolean(import.meta.env.VITEST) || import.meta.env.MODE === 'test') &&
  !globalThis.__JALNETRA_TEST_LIVE_API__;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredSession()?.user || null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const syncProfile = useCallback(async () => {
    const session = getStoredSession();
    if (!session?.access || isVitest()) return;
    setLoadingAuth(true);
    try {
      const me = await authService.getMe();
      setUser(me);
    } catch {
      // Keep user cleared if token invalid & refresh failed
      if (!getStoredSession()) {
        setUser(null);
      }
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    syncProfile();
  }, [syncProfile]);

  useEffect(() => {
    const handleExpired = () => {
      clearStoredSession();
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  const login = useCallback(async (credentials) => {
    const session = await authService.login(credentials);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (payload) => {
    const session = await authService.register(payload);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await authService.updateMe(payload);
    setUser(updated);
    return updated;
  }, []);

  const isAuthenticated = Boolean(user);
  const role = user?.role || null;
  const isViewer = role === 'viewer';
  const isAnalyst = role === 'analyst' || role === 'admin';
  const isAdmin = role === 'admin';
  // Read-only authenticated viewers are explicitly disallowed from operational writes
  const canWriteOperational = !isAuthenticated ? true : isAnalyst;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        loadingAuth,
        isViewer,
        isAnalyst,
        isAdmin,
        canWriteOperational,
        login,
        register,
        logout,
        updateProfile,
        syncProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      role: null,
      isAuthenticated: false,
      loadingAuth: false,
      isViewer: false,
      isAnalyst: false,
      isAdmin: false,
      canWriteOperational: true,
      login: async () => null,
      register: async () => null,
      logout: async () => {},
      updateProfile: async () => null,
      syncProfile: async () => {},
    };
  }
  return ctx;
}
