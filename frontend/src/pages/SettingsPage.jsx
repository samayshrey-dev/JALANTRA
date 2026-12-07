import { Cpu, Globe2, ShieldCheck, Sliders } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import { USE_MOCK_FALLBACK } from '../services/apiClient';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

export default function SettingsPage() {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
  const studyCity = import.meta.env.VITE_DEFAULT_STUDY_CITY || 'Chennai';

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Configuration & Integrity"
        subtitle="Study area defaults, provisional risk scale inspection, and API/ML adapter status."
        badge="Phase 2 · Read-Only Config"
      />

      <DomainDisclaimer title="Environment & Secret Discipline">
        Runtime settings are injected via Vite environment variables (`.env`). No secrets, database credentials, or trained model binaries are stored in the frontend bundle.
      </DomainDisclaimer>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="tech-panel rounded-md p-4">
          <div className="flex items-center gap-2 border-b border-[#183052] pb-2.5">
            <Globe2 className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F5F8FF]">Geospatial &amp; Study Area Defaults</h2>
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">Default Study City</dt>
              <dd className="font-mono text-[#F5F8FF]">{studyCity}, Tamil Nadu, India</dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">Administrative Reference</dt>
              <dd className="font-mono text-[#F5F8FF]">Greater Chennai Corporation (GCC)</dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">GeoJSON Exchange CRS</dt>
              <dd className="font-mono text-[#28D7FF]">EPSG:4326</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#91A4BC]">Local Projected CRS</dt>
              <dd className="font-mono text-[#91A4BC]">Configured in Phase 4 after GIS audit</dd>
            </div>
          </dl>
        </section>

        <section className="tech-panel rounded-md p-4">
          <div className="flex items-center gap-2 border-b border-[#183052] pb-2.5">
            <Cpu className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F5F8FF]">API &amp; ML Adapter Mode</h2>
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">API Base Endpoint</dt>
              <dd className="font-mono text-[#F5F8FF]">{apiUrl}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">Mock Fallback Mode</dt>
              <dd className="font-mono text-[#28D7FF]">
                {USE_MOCK_FALLBACK ? 'ENABLED (is_mock: true)' : 'DISABLED (Live API)'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#122440] pb-2">
              <dt className="text-[#91A4BC]">Confidence Score Policy</dt>
              <dd className="font-mono text-[#F5F8FF]">null unless model-validated</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#91A4BC]">Backend &amp; ML Integration</dt>
              <dd className="font-mono text-[#91A4BC]">Scheduled for Phases 3 &amp; 5</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="tech-panel rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#183052] pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F5F8FF]">
              Provisional Risk Classification Bands (0.00–1.00)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded border border-[#24466D] bg-[#0B1F3A] px-2 py-0.5 font-mono text-[10px] text-[#28D7FF]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Configurable · Uncalibrated UI Grouping
          </span>
        </div>

        <p className="mt-2.5 text-xs text-[#91A4BC]">{PROVISIONAL_THRESHOLD_NOTICE}</p>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PROVISIONAL_RISK_BANDS.map((band) => {
            const style = RISK_STYLES[band.key];
            return (
              <div
                key={band.key}
                className="rounded border border-[#183052] bg-[#050B16] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F5F8FF]">{band.label}</span>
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
