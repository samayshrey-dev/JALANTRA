import apiClient, {
  clearStoredSession,
  getStoredSession,
  setStoredSession,
} from './apiClient';

export const authService = {
  async login({ username, password }) {
    const res = await apiClient.post('/auth/login/', { username, password });
    const session = {
      access: res.data.access,
      refresh: res.data.refresh,
      user: res.data.user,
    };
    setStoredSession(session);
    return session;
  },

  async register({ username, email, password, organization = '' }) {
    const res = await apiClient.post('/auth/register/', {
      username,
      email,
      password,
      organization,
    });
    const session = {
      access: res.data.access,
      refresh: res.data.refresh,
      user: res.data.user,
    };
    setStoredSession(session);
    return session;
  },

  async logout() {
    const session = getStoredSession();
    try {
      if (session?.refresh && session?.access) {
        await apiClient.post('/auth/logout/', { refresh: session.refresh });
      }
    } catch {
      // Clear local credentials even if refresh token already expired
    } finally {
      clearStoredSession();
    }
  },

  async getMe() {
    const res = await apiClient.get('/auth/me/');
    const existing = getStoredSession();
    if (existing) {
      setStoredSession({ ...existing, user: res.data });
    }
    return res.data;
  },

  async updateMe(payload) {
    const res = await apiClient.patch('/auth/me/', payload);
    const existing = getStoredSession();
    if (existing) {
      setStoredSession({ ...existing, user: res.data });
    }
    return res.data;
  },

  async listUsers(params = {}) {
    const res = await apiClient.get('/auth/users/', { params });
    return res.data;
  },

  async createUser(payload) {
    const res = await apiClient.post('/auth/users/', payload);
    return res.data;
  },

  async updateUser(id, payload) {
    const res = await apiClient.patch(`/auth/users/${id}/`, payload);
    return res.data;
  },
};
