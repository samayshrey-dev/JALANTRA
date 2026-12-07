import { Bell, Cpu, Globe2, RotateCcw, ShieldCheck, Sliders, User } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import { USE_MOCK_FALLBACK } from '../services/apiClient';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

export default function SettingsPage() {
  const { prefs, updatePref, resetPrefs } = usePreferences();
  const { pushToast } = useToast();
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
        API endpoints and runtime flags are loaded from Vite environment variables (`.env`). Display and notification preferences are stored locally in your browser without exposing secrets.
      </DomainDisclaimer>

      {/* Account & Display + Notification Preferences */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2 border-b border-[#F1F5F9] pb-2.5">
            <User className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#0B1F3A]">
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
            <label className="flex cursor-pointer items-center justify-between rounded border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span>
                <span className="block font-medium text-[#0B1F3A]">Reduce Interface Motion</span>
                <span className="text-[11px] text-[#64748B]">
                  Minimizes transitions and animated effects across pages
                </span>
              </span>
              <input
                type="checkbox"
                checked={prefs.reducedMotion}
                onChange={() => handleToggle('reducedMotion', 'Reduced motion')}
                className="h-4 w-4 accent-[#1677FF]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span>
                <span className="block font-medium text-[#0B1F3A]">Show Provisional Scale Banner</span>
                <span className="text-[11px] text-[#64748B]">
                  Displays threshold calibration notice on Overview Dashboard
                </span>
              </span>
              <input
                type="checkbox"
                checked={prefs.showProvisionalNotice}
                onChange={() => handleToggle('showProvisionalNotice', 'Provisional notice')}
                className="h-4 w-4 accent-[#1677FF]"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2 border-b border-[#F1F5F9] pb-2.5">
            <Bell className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#0B1F3A]">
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
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
              <dt className="flex items-center gap-1.5 text-[#64748B]">
                <Globe2 className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />
                Default Study Area
              </dt>
              <dd className="font-mono text-[#0B1F3A]">{studyCity}, Tamil Nadu (GCC)</dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
              <dt className="flex items-center gap-1.5 text-[#64748B]">
                <Cpu className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />
                API Endpoint
              </dt>
              <dd className="font-mono text-[#0B1F3A]">{apiUrl}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#64748B]">Adapter Mode</dt>
              <dd className="font-mono text-[#1677FF]">
                {USE_MOCK_FALLBACK ? 'Mock Adapter (is_mock: true)' : 'Live Django API'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Provisional Risk Bands */}
      <section className="rounded border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[#0B1F3A]">
              Provisional Risk Classification Bands (0.00–1.00)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-[10px] text-[#1677FF]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Configurable · Uncalibrated UI Grouping
          </span>
        </div>

        <p className="mt-2.5 text-xs text-[#64748B]">{PROVISIONAL_THRESHOLD_NOTICE}</p>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PROVISIONAL_RISK_BANDS.map((band) => {
            const style = RISK_STYLES[band.key];
            return (
              <div
                key={band.key}
                className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#0B1F3A]">{band.label}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: style.hex }}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-sm text-[#1677FF] tabular-nums">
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
