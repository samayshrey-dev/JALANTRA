import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  CloudRain,
  Droplets,
  FlaskConical,
  Gauge,
} from 'lucide-react';
import DarkVeil from '../components/effects/DarkVeil';
import ScrambledText from '../components/effects/ScrambledText';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import logoUrl from '../assets/logo.svg';

const PROGRAMS = [
  {
    number: '01',
    title: 'Groundwater Depletion',
    route: '/groundwater',
    icon: Droplets,
    meta: 'Station resolution · m bgl',
    summary:
      'Longitudinal borewell depth tracking below ground level, pre- and post-monsoon seasonal comparisons, and location-first depletion horizon estimates.',
  },
  {
    number: '02',
    title: 'Urban Water Scarcity',
    route: '/scarcity',
    icon: Gauge,
    meta: 'Zone resolution · MLD',
    summary:
      'Supply-versus-demand accounting in million litres per day across urban zones to quantify recurring deficits and seasonal water stress.',
  },
  {
    number: '03',
    title: 'Flood Susceptibility',
    route: '/flooding',
    icon: CloudRain,
    meta: 'Zone resolution · Susceptibility index',
    summary:
      'Structural terrain vulnerability mapping combining elevation, slope, drainage capacity, and impervious cover. Distinct from real-time flood forecasting.',
  },
  {
    number: '04',
    title: 'Water Quality & Contamination',
    route: '/contamination',
    icon: FlaskConical,
    meta: 'Station resolution · pH / mg/L / NTU',
    summary:
      'Indicator monitoring across physicochemical and biological parameters with explicit lab-verification provenance—never claiming safety without validated proof.',
  },
];

const MILESTONES = [
  {
    phase: 'Step 01',
    title: 'Source-Verified Ingestion',
    description:
      'Every dataset enters with documented publisher, collection date, spatial granularity, and licence—keeping mock placeholders strictly isolated from observed records.',
  },
  {
    phase: 'Step 02',
    title: 'Chennai GCC Spatial Anchor',
    description:
      'Built around Greater Chennai Corporation zones, wards, and monitoring stations using EPSG:4326 GeoJSON exchange, extensible to additional Indian cities.',
  },
  {
    phase: 'Step 03',
    title: 'Dedicated ML Contracts',
    description:
      'Four separate predictors communicate over validated feature schemas, returning null confidence unless the trained model produces a calibrated estimate.',
  },
  {
    phase: 'Step 04',
    title: 'Transparent Risk & Reporting',
    description:
      'Normalized 0.00–1.00 scores group into provisional display bands for triage alerts, trend charts, and auditable CSV or JSON reports.',
  },
];

export default function LandingPage() {
  const [previewModule, setPreviewModule] = useState('Groundwater Depletion');
  const [openDropdown, setOpenDropdown] = useState(null);

  return (
    <div className="min-h-screen bg-[#060F1E] text-[#F5F8FF]">
      {/* Top Editorial Announcement Strip (RadiatingHope style) */}
      <div className="border-b border-[#172B47] bg-[#0B1F3A] px-4 py-2 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-sm bg-[#1677FF] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
              Study Area
            </span>
            <p className="text-[#D8E4F5]">
              <strong className="font-medium text-white">Chennai, Tamil Nadu:</strong> Active
              Greater Chennai Corporation reference build running in Phase 2 mock-adapter mode.
            </p>
          </div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 font-medium text-[#28D7FF] transition-colors hover:text-white"
          >
            <span>Review provenance</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Editorial Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#172B47]/80 bg-[#060F1E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logoUrl} alt="JALNETRA emblem" className="h-8 w-8" />
            <span className="text-base font-medium tracking-[-0.02em] text-[#F5F8FF]">
              JALNETRA<sup className="ml-0.5 text-[10px] text-[#91A4BC]">®</sup>
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-sm font-normal text-[#C8D6E8] md:flex"
          >
            <a href="#mission" className="transition-colors hover:text-white">
              Our Why
            </a>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('programs')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                aria-expanded={openDropdown === 'programs'}
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'programs' ? null : 'programs'))
                }
                className="inline-flex items-center gap-1 transition-colors hover:text-white"
              >
                <span>Modules</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              </button>
              {openDropdown === 'programs' && (
                <div className="absolute left-0 top-full w-64 pt-2">
                  <div className="rounded border border-[#1E3A5F] bg-[#0A172B] p-2 shadow-2xl">
                    {PROGRAMS.map((prog) => (
                      <Link
                        key={prog.route}
                        to={prog.route}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded px-3 py-2 text-xs text-[#C8D6E8] transition-colors hover:bg-[#112544] hover:text-white"
                      >
                        <span className="block font-medium text-[#F5F8FF]">{prog.title}</span>
                        <span className="mt-0.5 block text-[11px] text-[#91A4BC]">
                          {prog.meta}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <a href="#geospatial" className="transition-colors hover:text-white">
              Chennai Map
            </a>
            <a href="#process" className="transition-colors hover:text-white">
              Methodology
            </a>
            <Link to="/alerts" className="transition-colors hover:text-white">
              Alerts
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/map"
              className="hidden text-xs font-medium text-[#C8D6E8] transition-colors hover:text-[#28D7FF] sm:inline-block"
            >
              Risk Map
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-[#1677FF] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2584FF]"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* SECTION 1: FULL-BLEED ATMOSPHERIC HERO */}
      <section className="relative flex min-h-[86vh] flex-col justify-between overflow-hidden bg-[#060F1E]">
        <div className="absolute inset-0 z-0">
          <DarkVeil
            color="#1677FF"
            speed={0.45}
            scale={1}
            rotation={0}
            flow={1}
            warp={0}
            variation={0}
            sheen={0}
            glow={0.35}
            brightness={0.95}
            grain={0.03}
            quality={0.5}
            fade={0.15}
            opacity={1}
            mouseInteraction
            mouseStrength={1}
            intro
            lightMode={false}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#060F1E]/35 via-transparent to-[#060F1E]/95" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-4xl space-y-6">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#28D7FF]">
              India Water Intelligence Initiative
            </p>

            <h1 className="text-4xl font-normal leading-[1.06] tracking-[-0.04em] text-[#F5F8FF] sm:text-6xl lg:text-[4.5rem]">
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
              <span className="mt-2 block text-[#C8D6E8]">
                <ScrambledText
                  effect="scramble"
                  radius={100}
                  strength={0.85}
                  trail={0.5}
                  duration={1.35}
                  speed={0.5}
                  scrambleChars=".:"
                  clickBurst
                  intro
                >
                  Protecting it starts with intelligence.
                </ScrambledText>
              </span>
            </h1>

            <p className="max-w-2xl text-base font-normal leading-[1.55] text-[#C8D6E8] sm:text-lg">
              JALNETRA brings together environmental monitoring, geospatial analysis, and
              machine learning to help cities anticipate water stress—beginning with Chennai,
              Tamil Nadu.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#F5F8FF] px-6 py-3 text-sm font-medium text-[#060F1E] transition-colors hover:bg-[#28D7FF]"
              >
                <span>Explore the Console</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-full border border-[#F5F8FF]/30 px-6 py-3 text-sm font-normal text-[#F5F8FF] transition-colors hover:border-[#28D7FF] hover:text-[#28D7FF]"
              >
                <span>View Chennai Map</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-[#F5F8FF]/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#91A4BC] sm:px-6">
            <span>Reference Jurisdiction: Greater Chennai Corporation (GCC)</span>
            <span>GeoJSON Exchange: EPSG:4326 · Provisional Scale 0.00–1.00</span>
          </div>
        </div>
      </section>

      {/* SECTION 2: OUR WHY & MISSION (Light Editorial Paper Band — RadiatingHope rhythm) */}
      <section id="mission" className="bg-[#F7F9FC] py-24 text-[#0B1F3A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#1677FF]">
                Our Why &amp; Mission
              </p>
              <h2 className="mt-4 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
                <ScrambledText intro={false} clickBurst>
                  Urban water risk demands clarity, not guesswork.
                </ScrambledText>
              </h2>
            </div>

            <div className="space-y-8 lg:col-span-7">
              <p className="text-base leading-[1.6] text-[#334E6E] sm:text-lg">
                Coastal megacities face four intersecting water pressures: declining aquifer
                tables, seasonal supply–demand deficits, localized drainage flooding, and
                water-quality degradation. JALNETRA organizes these observations into one
                auditable system where historical measurements stay strictly separated from
                predictive estimates.
              </p>

              <div className="grid grid-cols-1 gap-8 border-t border-[#D6E0EC] pt-8 sm:grid-cols-3">
                <div>
                  <p className="text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
                    4 Modules
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#486588]">
                    Groundwater, water scarcity, flood susceptibility, and contamination screening.
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
                    Honest Scale
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#486588]">
                    Reports station or zone granularity accurately—never fabricating ward polygons.
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
                    Null Default
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#486588]">
                    Confidence stays null unless a trained model provides a validated estimate.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: CORE PROGRAMS (Clean Editorial Rows with Hairline Rules) */}
      <section id="programs" className="border-t border-[#E2E8F0] bg-white py-24 text-[#0B1F3A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 pb-12 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#1677FF]">
                Core Programs
              </p>
              <h2 className="mt-3 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
                Four pillars of urban water monitoring
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1677FF] hover:underline"
            >
              <span>Open overview console</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {PROGRAMS.map(({ number, title, route, icon: Icon, meta, summary }) => (
              <Link
                key={number}
                to={route}
                className="group grid grid-cols-1 items-center gap-4 py-8 transition-colors hover:bg-[#F7F9FC] md:grid-cols-12 md:px-4"
              >
                <div className="flex items-center gap-4 md:col-span-4">
                  <span className="font-mono text-xs text-[#647A96]">{number}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6E0EC] bg-[#F7F9FC] text-[#1677FF] transition-colors group-hover:border-[#1677FF]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-medium tracking-[-0.02em] text-[#0B1F3A] group-hover:text-[#1677FF]">
                      {title}
                    </h3>
                    <span className="text-xs text-[#647A96]">{meta}</span>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#486588] md:col-span-6">
                  {summary}
                </p>

                <div className="flex items-center justify-start md:col-span-2 md:justify-end">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B1F3A] group-hover:text-[#1677FF]">
                    <span>Explore</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: GEOSPATIAL ANCHOR (Deep Ocean Dark Band) */}
      <section id="geospatial" className="bg-[#081426] py-24 text-[#F5F8FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                Geospatial Intelligence
              </p>
              <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F5F8FF] sm:text-4xl">
                Grounded in Chennai geography
              </h2>
              <p className="text-sm leading-[1.65] text-[#C8D6E8]">
                Every location record anchors to Greater Chennai Corporation zones, wards, or
                station coordinates while keeping the schema ready for future cities. Verified
                ward boundaries load from PostGIS in Phase 4—never fabricated beforehand.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {PROGRAMS.map((p) => (
                  <button
                    key={p.number}
                    type="button"
                    onClick={() => setPreviewModule(p.title)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                      previewModule === p.title
                        ? 'border-[#28D7FF] bg-[#1677FF]/20 text-[#28D7FF]'
                        : 'border-[#1E3A5F] text-[#91A4BC] hover:border-[#28D7FF]/50 hover:text-white'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#28D7FF] hover:underline"
                >
                  <span>Open full spatial map</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ChennaiRiskMap activeModule={previewModule} heightClass="h-[360px]" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW IT WORKS (Light Paper Editorial Timeline) */}
      <section id="process" className="bg-[#F7F9FC] py-24 text-[#0B1F3A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#1677FF]">
              How It Works
            </p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#0B1F3A] sm:text-4xl">
              From field measurements to verified decisions
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 border-t border-[#D6E0EC] pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((item) => (
              <div key={item.phase} className="space-y-3">
                <span className="font-mono text-xs font-medium text-[#1677FF]">
                  {item.phase}
                </span>
                <h3 className="text-base font-medium tracking-[-0.02em] text-[#0B1F3A]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#486588]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: CLOSING CTA WITH SUBTLE DARKVEIL */}
      <section className="relative overflow-hidden bg-[#060F1E] py-24 text-center">
        <div className="absolute inset-0 z-0 opacity-65">
          <DarkVeil
            color="#1677FF"
            speed={0.35}
            glow={0.3}
            grain={0.03}
            mouseInteraction={false}
            intro={false}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#28D7FF]">
            Ready to Inspect
          </p>
          <h2 className="text-3xl font-normal leading-[1.12] tracking-[-0.03em] text-[#F5F8FF] sm:text-5xl">
            Explore the Chennai water intelligence workspace.
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#C8D6E8]">
            Review historical trends, test location-first scenario estimators, inspect alerts,
            and export provenance-tagged CSV or JSON reports.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-[#1677FF] px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2584FF]"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-2 rounded-full border border-[#F5F8FF]/30 px-7 py-3 text-sm text-[#F5F8FF] transition-colors hover:border-[#28D7FF] hover:text-[#28D7FF]"
            >
              <span>View Reports</span>
            </Link>
          </div>
        </div>
      </section>

      {/* EDITORIAL 4-COLUMN FOOTER */}
      <footer className="border-t border-[#172B47] bg-[#060F1E] py-14 text-xs text-[#91A4BC]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={logoUrl} alt="JALNETRA emblem" className="h-7 w-7" />
              <span className="text-sm font-medium text-[#F5F8FF]">JALNETRA®</span>
            </div>
            <p className="leading-relaxed">
              AI-Powered Urban Water Crisis Prediction System. Built with strict spatial and
              scientific provenance.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-medium text-[#F5F8FF]">Workspace</p>
            <ul className="space-y-2">
              <li>
                <Link to="/dashboard" className="hover:text-[#28D7FF]">
                  Dashboard Overview
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-[#28D7FF]">
                  Chennai Risk Map
                </Link>
              </li>
              <li>
                <Link to="/alerts" className="hover:text-[#28D7FF]">
                  Alert Queue
                </Link>
              </li>
              <li>
                <Link to="/reports" className="hover:text-[#28D7FF]">
                  Reports &amp; Exports
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-medium text-[#F5F8FF]">Intelligence Modules</p>
            <ul className="space-y-2">
              {PROGRAMS.map((p) => (
                <li key={p.route}>
                  <Link to={p.route} className="hover:text-[#28D7FF]">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-medium text-[#F5F8FF]">Configuration</p>
            <p>Study Area: Chennai, Tamil Nadu, India</p>
            <p>CRS Exchange: EPSG:4326</p>
            <p>Phase 2 Status: Mock Adapter (`is_mock: true`)</p>
            <Link to="/settings" className="inline-block text-[#28D7FF] hover:underline">
              System Preferences →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
