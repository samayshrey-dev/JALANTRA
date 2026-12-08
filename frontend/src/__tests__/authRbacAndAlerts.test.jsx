import axios from 'axios';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient, {
  AUTH_EXPIRED_EVENT,
  AUTH_STORAGE_KEY,
  clearStoredSession,
  getStoredSession,
  setStoredSession,
} from '../services/apiClient';
import { authService } from '../services/authService';
import { alertsService } from '../services/alertsService';
import { AuthProvider } from '../context/AuthContext';
import { PreferencesProvider, usePreferences } from '../context/PreferencesContext';
import { ToastProvider } from '../context/ToastContext';
import { FilterProvider } from '../context/FilterContext';
import { AlertProvider } from '../context/AlertContext';
import AppRoutes from '../routes/AppRoutes';
import LoginPage from '../pages/LoginPage';
import AlertsPage from '../pages/AlertsPage';
import TopHeader from '../components/layout/TopHeader';
import MockDataBanner from '../components/common/MockDataBanner';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => <div style={{ width: 600, height: 240 }}>{children}</div>,
  };
});

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => <div data-testid="leaflet-tiles" />,
  GeoJSON: () => <div data-testid="leaflet-geojson" />,
  CircleMarker: ({ children }) => <div>{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  Tooltip: ({ children }) => <div>{children}</div>,
  useMap: () => ({ zoomIn: vi.fn(), zoomOut: vi.fn(), setView: vi.fn(), invalidateSize: vi.fn() }),
  useMapEvents: () => null,
}));

function renderAppRoute(initialEntries = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <PreferencesProvider>
          <ToastProvider>
            <FilterProvider>
              <AlertProvider>
                <AppRoutes />
              </AlertProvider>
            </FilterProvider>
          </ToastProvider>
        </PreferencesProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Phase 4E Auth, RBAC, Refresh Interceptor, and Alerts Workflows', () => {
  const originalAdapter = apiClient.defaults.adapter;

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    clearStoredSession();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('handles JWT 401 access expiry with single-flight refresh retry and clears expired sessions on refresh failure', async () => {
    setStoredSession({
      access: 'expired-access-token',
      refresh: 'valid-refresh-token',
      user: { id: 'u-1', username: 'samay_analyst', role: 'analyst' },
    });

    let callCount = 0;
    let force401 = false;
    apiClient.defaults.adapter = async (config) => {
      callCount += 1;
      if (!force401 && config.headers?.Authorization === 'Bearer new-access-token') {
        return {
          data: { count: 1, results: [{ id: 'a1' }], is_mock: false },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }
      const err = new Error('Token expired');
      err.response = { status: 401, data: { detail: 'Given token not valid for any token type' } };
      err.config = config;
      throw err;
    };

    const refreshSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { access: 'new-access-token', refresh: 'rotated-refresh-token' },
    });

    const res = await apiClient.get('/alerts/');
    expect(res.status).toBe(200);
    expect(callCount).toBe(2);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(getStoredSession().access).toBe('new-access-token');
    expect(getStoredSession().refresh).toBe('rotated-refresh-token');

    // Failed refresh clears stored session and emits AUTH_EXPIRED_EVENT
    force401 = true;
    const expiredListener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, expiredListener);
    refreshSpy.mockRejectedValueOnce({ response: { status: 401, data: { detail: 'Token blacklisted' } } });

    await expect(apiClient.get('/alerts/')).rejects.toMatchObject({ status: 401 });
    expect(getStoredSession()).toBeNull();
    expect(expiredListener).toHaveBeenCalledTimes(1);
    window.removeEventListener(AUTH_EXPIRED_EVENT, expiredListener);
  });

  it('supports Login error handling, Login success, and Register (Viewer) workflow', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'getMe').mockResolvedValue(null);
    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockRejectedValueOnce(new Error('No active account found with the given credentials'))
      .mockResolvedValueOnce({
        access: 'tok-acc',
        refresh: 'tok-ref',
        user: { id: 'u-2', username: 'field_op', role: 'analyst', organization: 'WRD' },
      });
    const registerSpy = vi.spyOn(authService, 'register').mockResolvedValueOnce({
      access: 'reg-acc',
      refresh: 'reg-ref',
      user: { id: 'u-3', username: 'new_viewer', role: 'viewer', organization: 'Civic Group' },
    });

    const loginRender = render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <ToastProvider>
            <LoginPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/username/i), 'field_op');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword');
    await user.click(screen.getAllByRole('button', { name: /^sign in$/i })[1]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/no active account found/i);

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'ValidPassword!1');
    await user.click(screen.getAllByRole('button', { name: /^sign in$/i })[1]);
    expect(loginSpy).toHaveBeenCalledTimes(2);
    expect(
      await screen.findByRole('heading', { name: /signed in as field_op/i })
    ).toBeInTheDocument();

    loginRender.unmount();
    clearStoredSession();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <ToastProvider>
            <LoginPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.click(screen.getAllByRole('button', { name: /register \(viewer\)/i })[0]);
    const usernameInputs = screen.getAllByLabelText(/username/i);
    await user.type(usernameInputs[usernameInputs.length - 1], 'new_viewer');
    await user.type(screen.getByLabelText(/email address/i), 'viewer@chennai.in');
    await user.type(screen.getByLabelText(/organization/i), 'Civic Group');
    const pwdInputs = screen.getAllByLabelText(/password/i);
    await user.type(pwdInputs[pwdInputs.length - 1], 'StrongPassword!42');
    await user.click(screen.getByRole('button', { name: /create viewer account/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        username: 'new_viewer',
        email: 'viewer@chennai.in',
        password: 'StrongPassword!42',
        organization: 'Civic Group',
      });
    });
  });

  it('enforces ProtectedRoute login redirects, 403 RBAC blocking on /admin/users, and AUTH_EXPIRED_EVENT sign-out', async () => {
    // 1. Unauthenticated /account redirects to /login
    const unauthRender = renderAppRoute(['/account']);
    expect(await screen.findByRole('heading', { level: 1, name: /operator sign in/i })).toBeInTheDocument();
    unauthRender.unmount();

    // 2. Viewer and Analyst roles are blocked with 403 on /admin/users
    for (const role of ['viewer', 'analyst']) {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          access: 'mock-access',
          refresh: 'mock-refresh',
          user: { id: `u-${role}`, username: `${role}_user`, role },
        })
      );
      vi.spyOn(authService, 'getMe').mockResolvedValue({ id: `u-${role}`, username: `${role}_user`, role });
      const roleRender = renderAppRoute(['/admin/users']);
      expect(
        await screen.findByRole('heading', { level: 1, name: /403 — role access restricted/i })
      ).toBeInTheDocument();
      roleRender.unmount();
    }

    // 3. Admin can access /admin/users directory and AUTH_EXPIRED_EVENT signs user out cleanly
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        access: 'admin-access',
        refresh: 'admin-refresh',
        user: { id: 'u-admin', username: 'jalnetra_admin', role: 'admin' },
      })
    );
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-admin',
      username: 'jalnetra_admin',
      role: 'admin',
    });
    vi.spyOn(authService, 'listUsers').mockResolvedValue({
      count: 2,
      results: [
        {
          id: 'u-admin',
          username: 'jalnetra_admin',
          email: 'admin@jalnetra.in',
          role: 'admin',
          organization: 'JALNETRA',
          is_active: true,
        },
        {
          id: 'u-viewer',
          username: 'chennai_viewer',
          email: 'viewer@jalnetra.in',
          role: 'viewer',
          organization: 'Public',
          is_active: true,
        },
      ],
    });

    renderAppRoute(['/admin/users']);
    expect(
      await screen.findByRole('heading', { level: 1, name: /user & role administration/i })
    ).toBeInTheDocument();
    expect(await screen.findByText('chennai_viewer')).toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: /operator sign in/i })
    ).toBeInTheDocument();
  });

  it('filters TopHeader notification bell badge dynamically using prefs.notifySeverity', async () => {
    const user = userEvent.setup();

    function SeverityHarness() {
      const { updatePref } = usePreferences();
      return (
        <>
          <TopHeader onMenuOpen={() => {}} />
          <button type="button" onClick={() => updatePref('notifySeverity', 'critical_only')}>
            Switch Critical Only
          </button>
        </>
      );
    }

    render(
      <MemoryRouter>
        <AuthProvider>
          <PreferencesProvider>
            <ToastProvider>
              <FilterProvider>
                <AlertProvider>
                  <SeverityHarness />
                </AlertProvider>
              </FilterProvider>
            </ToastProvider>
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // MOCK_ALERTS contains 2 active alerts (1 critical, 1 high)
    expect(await screen.findByRole('button', { name: /view alerts \(2 active\)/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /switch critical only/i }));
    expect(await screen.findByRole('button', { name: /view alerts \(1 active\)/i })).toBeInTheDocument();
  });

  it('enforces viewer read-only lock and supports detail audit modal, pagination, and note submission on AlertsPage', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        access: 'viewer-acc',
        refresh: 'viewer-ref',
        user: { id: 'u-v', username: 'readonly_viewer', role: 'viewer' },
      })
    );
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-v',
      username: 'readonly_viewer',
      role: 'viewer',
    });

    const viewRender = render(
      <MemoryRouter>
        <AuthProvider>
          <PreferencesProvider>
            <ToastProvider>
              <FilterProvider>
                <AlertProvider>
                  <AlertsPage />
                </AlertProvider>
              </FilterProvider>
            </ToastProvider>
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/viewer role \(read-only\)/i)).toBeInTheDocument();
    const ackButtonsViewer = await screen.findAllByRole('button', { name: /acknowledge/i });
    expect(ackButtonsViewer[0]).toBeDisabled();
    viewRender.unmount();

    // Analyst workflow with Verified DB alert, pagination, inspect audit modal, and resolve note
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        access: 'analyst-acc',
        refresh: 'analyst-ref',
        user: { id: 'u-a', username: 'chennai_analyst', role: 'analyst' },
      })
    );
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-a',
      username: 'chennai_analyst',
      role: 'analyst',
    });

    const verifiedAlert = {
      id: 'alt-real-01',
      module: 'contamination',
      location_id: 'loc-station-1',
      location_code: 'CGWB-STN-1',
      location_name: 'Velachery Monitoring Station',
      severity: 'high',
      status: 'active',
      source_type: 'observation_rule',
      source_reference: 'BIS-IS10500:sample-1',
      title: 'Velachery Monitoring Station: Nitrate Above BIS Reference',
      message: 'Observed Nitrate 56.4 mg/L (> 45 mg/L BIS limit). Requires lab verification.',
      created_at: '2026-12-06T09:00:00Z',
      is_mock: false,
      data_source: 'database',
      audit_history: [
        {
          id: 'log-1',
          action: 'created',
          actor_username: null,
          previous_status: '',
          new_status: 'active',
          note: 'Generated from CGWB observation.',
          created_at: '2026-12-06T09:00:00Z',
        },
      ],
    };

    const listSpy = vi.spyOn(alertsService, 'list').mockResolvedValue({
      count: 15,
      results: [verifiedAlert],
      status_counts: { total: 15, active: 15, acknowledged: 0, resolved: 0 },
      is_mock: false,
      data_source: 'database',
    });
    vi.spyOn(alertsService, 'getDetail').mockResolvedValue(verifiedAlert);
    const resolveSpy = vi.spyOn(alertsService, 'resolve').mockResolvedValue({
      ...verifiedAlert,
      status: 'resolved',
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <PreferencesProvider>
            <ToastProvider>
              <FilterProvider>
                <AlertProvider>
                  <AlertsPage />
                  <MockDataBanner isMock={false} context="Verified DB check" />
                </AlertProvider>
              </FilterProvider>
            </ToastProvider>
          </PreferencesProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Velachery Monitoring Station: Nitrate Above BIS Reference/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Verified DB/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/BIS Rule/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    // Open Inspect & Audit modal
    await user.click(screen.getByRole('button', { name: /inspect & audit/i }));
    const auditDialog = await screen.findByRole('dialog', { name: /velachery monitoring station/i });
    expect(within(auditDialog).getByText(/BIS-IS10500:sample-1/i)).toBeInTheDocument();
    expect(within(auditDialog).getByText(/Generated from CGWB observation/i)).toBeInTheDocument();
    await user.click(within(auditDialog).getByRole('button', { name: /^close$/i }));

    // Trigger pagination Next
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });

    // Resolve with operator note
    await user.click(screen.getByRole('button', { name: /^resolve$/i }));
    const resolveDialog = await screen.findByRole('dialog', { name: /resolve alert/i });
    await user.type(within(resolveDialog).getByRole('textbox'), 'Confirmed follow-up sampling booked');
    await user.click(within(resolveDialog).getByRole('button', { name: /mark resolved/i }));

    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('alt-real-01', 'Confirmed follow-up sampling booked');
    });
  });
});
