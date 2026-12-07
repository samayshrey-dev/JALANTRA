import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CloudRain,
  Cpu,
  Database,
  Droplets,
  FlaskConical,
  Gauge,
  Globe2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import DarkVeil from '../components/effects/DarkVeil';
import ScrambledText from '../components/effects/ScrambledText';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import logoUrl from '../assets/logo.svg';

const MODULES = [
  {
    code: 'MOD-01',
    title: 'Groundwater Depletion',
    route: '/groundwater',
    icon: Droplets,
    resolution: 'station',
    unit: 'm bgl',
    summary:
      'Monitors borewell water-table depth below ground level, tracks seasonal pre/post-monsoon recovery, and runs location-first depletion horizon estimates.',
  },
  {
    code: 'MOD-02',
    title: 'Water Scarcity',
    route: '/scarcity',
    icon: Gauge,
    resolution: 'zone',
    unit: 'MLD',
    summary:
      'Evaluates urban supply against projected demand in million litres per day to surface supply-demand deficits and scarcity pressure across zones.',
  },
  {
    code: 'MOD-03',
    title: 'Flood Susceptibility',
    route: '/flooding',
    icon: CloudRain,
    resolution: 'zone',
    unit: 'index (0–1)',
    summary:
      'Maps structural flood-prone terrain using elevation, slope, drainage capacity, impervious surface cover, and rainfall scenarios. Not real-time forecasting.',
  },
  {
    code: 'MOD-04',
    title: 'Water Contamination',
    route: '/contamination',
    icon: FlaskConical,
    resolution: 'station',
    unit: 'pH / mg/L / NTU',
    summary:
      'Analyzes physicochemical and biological indicators with explicit lab-verification provenance—never declaring potability without validated evidence.',
  },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Environmental & GIS Ingestion',
    detail:
      'Records source, date, spatial resolution, and licence for every Chennai GCC and station dataset.',
  },
  {
    step: '02',
    title: 'PostGIS Spatial Anchor',
    detail:
      'Hierarchical City → Zone → Ward → Station model exchanging geometries strictly in EPSG:4326.',
  },
  {
    step: '03',
    title: 'Isolated ML Contracts',
    detail:
      'Four independent inference interfaces returning null confidence unless validated by the trained model.',
  },
  {
    step: '04',
    title: 'Provisional Risk & Alerting',
    detail:
      'Configurable 0.00–1.00 display bands driving triage alerts, trend charts, and auditable CSV exports.',
  },
];

export default function LandingPage() {
  const [previewModule, setPreviewModule] = useState('groundwater');

  return (
    <div className="min-h-screen bg-[#050B16] text-[#F5F8FF]">
      {/* Floating Mission Header */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[#183052]/80 bg-[#050B16]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logoUrl} alt="JALNETRA emblem" className="h-8 w-8" />
            <div>
              <span className="font-display block text-sm font-bold tracking-[0.12em] text-[#F5F8FF]">
                JALNETRA
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#28D7FF]">
                Urban Water Intelligence
              </span>
            </div>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-xs font-medium text-[#91A4BC] md:flex"
          >
            <a href="#mission" className="transition-colors hover:text-[#F5F8FF]">
              Mission
            </a>
            <a href="#modules" className="transition-colors hover:text-[#F5F8FF]">
              Modules
            </a>
            <a href="#geospatial" className="transition-colors hover:text-[#F5F8FF]">
              Geospatial
            </a>
            <a href="#architecture" className="transition-colors hover:text-[#F5F8FF]">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded border border-[#24466D] bg-[#091426] px-2.5 py-1 font-mono text-[10px] text-[#28D7FF] sm:inline-block">
              PHASE 2 · MOCK MODE
            </span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded border border-[#1677FF] bg-[#1677FF] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2584FF]"
            >
              Launch Console
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* SECTION 1: FULL-SCREEN CINEMATIC HERO */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-16">
        <div className="absolute inset-0 z-0">
          <DarkVeil
            color="#1677FF"
            speed={0.5}
            scale={1}
            rotation={0}
            flow={1}
            warp={0}
            variation={0}
            sheen={0}
            glow={0.4}
            brightness={1}
            grain={0.03}
            quality={0.5}
            fade={0}
            opacity={1}
            mouseInteraction
            mouseStrength={1}
            intro
            lightMode={false}
          />
          <div className="tech-grid-bg absolute inset-0 opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050B16]/40 via-transparent to-[#050B16]" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2.5 rounded border border-[#24466D] bg-[#091426]/85 px-3 py-1.5 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#28D7FF] shadow-[0_0_8px_#28D7FF]" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#28D7FF]">
                India Water Intelligence Initiative
              </span>
            </div>

            <h1 className="font-display mt-7 text-4xl font-bold leading-[1.08] tracking-tight text-[#F5F8FF] sm:text-5xl lg:text-6xl">
              <ScrambledText
                className="scrambled-text-demo block"
                effect="scramble"
                radius={100}
                strength={1}
                trail={0.6}
                duration={1.2}
                speed={0.5}
                scrambleChars=".:"
                clickBurst
                intro
              >
                WATER IS OUR FUTURE.
              </ScrambledText>
              <span className="mt-2 block text-[#91A4BC]">
                <ScrambledText
                  effect="scramble"
                  radius={100}
                  strength={0.9}
                  trail={0.5}
                  duration={1.35}
                  speed={0.5}
                  scrambleChars=".:"
                  clickBurst
                  intro
                >
                  PROTECTING IT STARTS WITH INTELLIGENCE.
                </ScrambledText>
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-[#C8D6E8] sm:text-base">
              JALNETRA transforms environmental data, geospatial intelligence and artificial
              intelligence into actionable urban water risk insights — engineered for{' '}
              <span className="font-medium text-[#F5F8FF]">Chennai, Tamil Nadu</span> using
              Greater Chennai Corporation geography and built to scale nationwide.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded border border-[#28D7FF]/40 bg-[#1677FF] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#2383FF]"
              >
                Enter Intelligence Console
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded border border-[#24466D] bg-[#091426]/85 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F5F8FF] backdrop-blur-sm transition-colors hover:border-[#28D7FF]/60 hover:text-[#28D7FF]"
              >
                <Globe2 className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
                Explore Risk Map
              </Link>
            </div>
          </div>
        </div>

        {/* Telemetry Provenance Strip */}
        <div className="relative z-10 border-t border-[#183052] bg-[#050B16]/90 backdrop-blur-md">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-4 font-mono text-[11px] sm:px-6 lg:grid-cols-4">
            <div>
              <span className="block text-[#91A4BC]">INITIAL STUDY AREA</span>
              <span className="mt-0.5 block text-[#F5F8FF]">Chennai, Tamil Nadu (GCC)</span>
            </div>
            <div>
              <span className="block text-[#91A4BC]">SPATIAL EXCHANGE</span>
              <span className="mt-0.5 block text-[#28D7FF]">GeoJSON · EPSG:4326</span>
            </div>
            <div>
              <span className="block text-[#91A4BC]">RISK SCALE</span>
              <span className="mt-0.5 block text-[#F5F8FF]">0.00–1.00 (Provisional Bands)</span>
            </div>
            <div>
              <span className="block text-[#91A4BC]">DATA ADAPTER STATUS</span>
              <span className="mt-0.5 block text-[#28D7FF]">Phase 2 Mock Mode (is_mock: true)</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: MISSION & SCIENTIFIC INTEGRITY */}
      <section id="mission" className="border-t border-[#183052] bg-[#071020] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#28D7FF]">
                01 // Mission &amp; Integrity
              </span>
              <h2 className="font-display mt-3 text-2xl font-bold tracking-tight text-[#F5F8FF] sm:text-3xl">
                <ScrambledText intro={false} clickBurst>
                  BUILT FOR SCIENTIFIC HONESTY.
                </ScrambledText>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#91A4BC]">
                Urban water decisions cannot rely on opaque black-box scores or fabricated map
                overlays. JALNETRA enforces strict separation between historical field
                observations, ML model outputs, and pre-integration mock placeholders.
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs text-[#28D7FF]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Reference Geography: Greater Chennai Corporation Zones &amp; Wards</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  title: 'Resolution Honesty',
                  text: 'Never claims ward-level precision when underlying borewell or water-quality datasets only support station or zone granularity.',
                },
                {
                  title: 'Validated Confidence Only',
                  text: 'Confidence scores remain null unless the trained model supplies a calibrated, validated estimate—never hardcoded.',
                },
                {
                  title: 'Susceptibility ≠ Forecasting',
                  text: 'Flood analytics explicitly model terrain and drainage susceptibility under rainfall scenarios, distinct from real-time flood alerts.',
                },
                {
                  title: 'Evidence-Backed Quality',
                  text: 'Water-quality indicators track laboratory verification status and never declare water safe or unsafe without validated proof.',
                },
              ].map((card) => (
                <div key={card.title} className="tech-panel rounded p-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#F5F8FF]">{card.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#91A4BC]">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: FOUR INTELLIGENCE MODULES */}
      <section id="modules" className="border-t border-[#183052] bg-[#050B16] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#28D7FF]">
                02 // Core Modules
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#F5F8FF] sm:text-3xl">
                FOUR URBAN WATER RISK DOMAINS
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[#28D7FF] hover:underline"
            >
              Open Live Dashboard
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {MODULES.map(({ code, title, route, icon: Icon, resolution, unit, summary }) => (
              <Link
                key={code}
                to={route}
                className="tech-panel group flex flex-col justify-between rounded p-6 transition-colors hover:border-[#28D7FF]/50"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#28D7FF]">{code}</span>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[#91A4BC]">
                      <span className="rounded border border-[#183052] bg-[#050B16] px-2 py-0.5">
                        res: {resolution}
                      </span>
                      <span className="rounded border border-[#183052] bg-[#050B16] px-2 py-0.5">
                        {unit}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <span className="rounded border border-[#24466D] bg-[#0B1F3A] p-2 text-[#28D7FF]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#F5F8FF] group-hover:text-[#28D7FF]">
                      {title}
                    </h3>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#91A4BC]">{summary}</p>
                </div>

                <div className="mt-5 flex items-center gap-1.5 font-mono text-[11px] text-[#28D7FF]">
                  <span>Inspect Module</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: GEOSPATIAL INTELLIGENCE PREVIEW */}
      <section id="geospatial" className="border-t border-[#183052] bg-[#071020] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#28D7FF]">
                03 // Geospatial Preview
              </span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F8FF] sm:text-3xl">
                CHENNAI SPATIAL ANCHOR
              </h2>
              <p className="text-sm leading-relaxed text-[#91A4BC]">
                Built around Greater Chennai Corporation administrative hierarchy (`City → Zone →
                Ward`) and hydro-monitoring stations. Geometries exchange strictly in{' '}
                <code className="font-mono text-[#28D7FF]">EPSG:4326</code> without fabricated
                ward boundaries prior to Phase 4 dataset ingestion.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {MODULES.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() => setPreviewModule(m.title)}
                    className={`rounded border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                      previewModule === m.title
                        ? 'border-[#28D7FF]/60 bg-[#1677FF]/15 text-[#28D7FF]'
                        : 'border-[#183052] bg-[#091426] text-[#91A4BC] hover:text-[#F5F8FF]'
                    }`}
                  >
                    {m.title}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 rounded border border-[#24466D] bg-[#091426] px-4 py-2 text-xs font-semibold text-[#F5F8FF] hover:border-[#28D7FF]/60 hover:text-[#28D7FF]"
                >
                  Open Full Spatial Map
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ChennaiRiskMap activeModule={previewModule} heightClass="h-[340px]" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW IT WORKS / PIPELINE */}
      <section id="architecture" className="border-t border-[#183052] bg-[#050B16] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#28D7FF]">
              04 // How It Works
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F8FF] sm:text-3xl">
              FROM RAW OBSERVATIONS TO ACTIONABLE INTELLIGENCE
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item) => (
              <div key={item.step} className="tech-panel rounded p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#28D7FF]">
                    STAGE {item.step}
                  </span>
                  {item.step === '02' ? (
                    <Database className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
                  ) : item.step === '03' ? (
                    <Cpu className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
                  ) : (
                    <Globe2 className="h-4 w-4 text-[#1677FF]" aria-hidden="true" />
                  )}
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#F5F8FF]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#91A4BC]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#183052] bg-[#050B16] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[#91A4BC] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src={logoUrl} alt="JALNETRA emblem" className="h-6 w-6" />
            <span>
              <strong className="text-[#F5F8FF]">JALNETRA</strong> — Urban Water Crisis Prediction
              System · Chennai Reference Build
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px]">
            <Link to="/dashboard" className="hover:text-[#28D7FF]">
              Dashboard
            </Link>
            <Link to="/map" className="hover:text-[#28D7FF]">
              Risk Map
            </Link>
            <Link to="/reports" className="hover:text-[#28D7FF]">
              Reports
            </Link>
            <Link to="/settings" className="hover:text-[#28D7FF]">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
