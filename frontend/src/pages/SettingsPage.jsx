import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Cpu, Globe2, KeyRound, LogOut, RotateCcw, Shield, ShieldCheck, Sliders, User } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import { USE_MOCK_FALLBACK } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout, updateProfile } = useAuth();
  const { prefs, updatePref, resetPrefs } = usePreferences();
  const { pushToast } = useToast();
  const [orgInput, setOrgInput] = useState(user?.organization || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
  const studyCity = import.meta.env.VITE_DEFAULT_STUDY_CITY || 'Chennai';

  const handleToggle = (key, label) => {
    const next = !prefs[key];
    updatePref(key, next);
    pushToast({
      title: `${label} ${next ? 'enabled' : 'disabled'}`,
      tone: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Configuration & Preferences"
        subtitle="Workspace display density, notification preferences, study area defaults, and provisional risk scale."
        badge="Phase 2 · Local Preferences"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'System' }, { label: 'Settings' }]}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              resetPrefs();
              pushToast({ title: 'Preferences reset to defaults', tone: 'info' });
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Defaults
          </Button>
        }
      />

      <DomainDisclaimer title="Environment & Secret Discipline">
        API endpoints and runtime flags are loaded from Vite environment variables (`.env`). Authentication uses short-lived 15-minute JWT access tokens with rotating single-use refresh tokens and logout blacklisting without storing passwords in browser storage; see project security docs for XSS vs. HttpOnly-cookie BFF trade-offs.
      </DomainDisclaimer>

      {/* Authenticated Session & Role Card */}
      <section className="ocean-panel rounded p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Authentication &amp; Role Status
            </h2>
          </div>
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button variant="secondary" size="sm" onClick={() => navigate('/admin/users')}>
                  Manage Users &amp; Roles
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await logout();
                  pushToast({ title: 'Signed out cleanly', tone: 'info' });
                  navigate('/login');
                }}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </Button>
            </div>
          ) : (
            <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Sign In / Register
            </Button>
          )}
        </div>

        {isAuthenticated ? (
          <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-4">
            <div>
              <span className="text-[#7E95B3]">Username</span>
              <p className="mt-1 font-medium text-[#F4F8FF]">{user.username}</p>
            </div>
            <div>
              <span className="text-[#7E95B3]">Assigned RBAC Role</span>
              <p className="mt-1 font-mono uppercase text-[#28D7FF]">{user.role}</p>
            </div>
            <div className="flex items-end gap-2 md:col-span-2">
              <div className="flex-1">
                <Input
                  label="Organization"
                  value={orgInput}
                  onChange={(e) => setOrgInput(e.target.value)}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={savingProfile}
                onClick={async () => {
                  setSavingProfile(true);
                  try {
                    await updateProfile({ organization: orgInput });
                    pushToast({ title: 'Organization updated', tone: 'success' });
                  } catch (err) {
                    pushToast({
                      title: 'Update failed',
                      description: err?.message,
                      tone: 'error',
                    });
                  } finally {
                    setSavingProfile(false);
                  }
                }}
              >
                {savingProfile ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs text-[#A8BCD6]">
            Currently viewing in guest session. Sign in with your JALNETRA operator account for role-scoped alert transitions and ML sandbox operations.
          </p>
        )}
      </section>

      {/* Account & Display + Notification Preferences */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="ocean-panel space-y-4 rounded p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
            <User className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Analyst Profile &amp; Display
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Display Name"
              value={prefs.displayName}
              onChange={(e) => updatePref('displayName', e.target.value)}
            />
            <Select
              label="Table Density"
              value={prefs.density}
              onChange={(val) => {
                updatePref('density', val);
                pushToast({ title: `Table density set to ${val}` });
              }}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </div>

          <div className="space-y-2.5 pt-1 text-xs">
            <label className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-[#050C1A] px-3.5 py-2.5">
              <span>
                <span className="block font-medium text-[#F4F8FF]">Reduce Interface Motion</span>
                <span className="text-[11px] text-[#7E95B3]">
                  Minimizes transitions and animated effects across pages
                </span>
              </span>
              <input
                type="checkbox"
                checked={prefs.reducedMotion}
                onChange={() => handleToggle('reducedMotion', 'Reduced motion')}
                className="h-4 w-4 accent-[#28D7FF]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-[#050C1A] px-3.5 py-2.5">
              <span>
                <span className="block font-medium text-[#F4F8FF]">Show Provisional Scale Banner</span>
                <span className="text-[11px] text-[#7E95B3]">
                  Displays threshold calibration notice on Overview Dashboard
                </span>
              </span>
              <input
                type="checkbox"
                checked={prefs.showProvisionalNotice}
                onChange={() => handleToggle('showProvisionalNotice', 'Provisional notice')}
                className="h-4 w-4 accent-[#28D7FF]"
              />
            </label>
          </div>
        </section>

        <section className="ocean-panel space-y-4 rounded p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
            <Bell className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Notification &amp; Adapter Settings
            </h2>
          </div>

          <Select
            label="Alert Notification Threshold"
            value={prefs.notifySeverity}
            onChange={(val) => {
              updatePref('notifySeverity', val);
              pushToast({ title: 'Notification threshold updated' });
            }}
            options={[
              { value: 'all', label: 'All Severities (Warning, High, Critical)' },
              { value: 'high_critical', label: 'High & Critical Only' },
              { value: 'critical_only', label: 'Critical Only' },
            ]}
          />

          <dl className="space-y-2.5 pt-1 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <dt className="flex items-center gap-1.5 text-[#A8BCD6]">
                <Globe2 className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                Default Study Area
              </dt>
              <dd className="font-mono text-[#F4F8FF]">{studyCity}, Tamil Nadu (GCC)</dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <dt className="flex items-center gap-1.5 text-[#A8BCD6]">
                <Cpu className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                API Endpoint
              </dt>
              <dd className="font-mono text-[#F4F8FF]">{apiUrl}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#A8BCD6]">Adapter Mode</dt>
              <dd className="font-mono text-[#28D7FF]">
                {USE_MOCK_FALLBACK ? 'API-First (Explicit Offline Mock Fallback)' : 'Strict Live Django API'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Provisional Risk Bands */}
      <section className="ocean-panel rounded p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Provisional Risk Classification Bands (0.00–1.00)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded border border-[#28D7FF]/30 bg-[#1677FF]/20 px-2.5 py-0.5 font-mono text-[10px] text-[#28D7FF]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Configurable · Uncalibrated UI Grouping
          </span>
        </div>

        <p className="mt-2.5 text-xs text-[#A8BCD6]">{PROVISIONAL_THRESHOLD_NOTICE}</p>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PROVISIONAL_RISK_BANDS.map((band) => {
            const style = RISK_STYLES[band.key];
            return (
              <div
                key={band.key}
                className="rounded border border-white/10 bg-[#050C1A] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#F4F8FF]">{band.label}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: style.hex }}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-sm text-[#28D7FF] tabular-nums">
                  {band.min.toFixed(2)} – {band.max.toFixed(2)}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
