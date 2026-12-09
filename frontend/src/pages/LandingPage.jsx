import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  CloudRain,
  Droplets,
  FlaskConical,
  Gauge,
  MapPin,
} from 'lucide-react';
import DarkVeil from '../components/effects/DarkVeil';
import ScrambledText from '../components/effects/ScrambledText';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import TrendChart from '../components/charts/TrendChart';
import logoUrl from '../assets/logo.svg';
import heroWaterImg from '../assets/images/hero-chennai-water.jpg';
import groundwaterImg from '../assets/images/module-groundwater.jpg';
import scarcityFloodImg from '../assets/images/module-scarcity-flood.jpg';
import waterQualityImg from '../assets/images/module-water-quality.jpg';

const PROGRAMS = [
  {
    key: 'groundwater',
    number: '01',
    title: 'Groundwater Depletion',
    route: '/groundwater',
    icon: Droplets,
    image: groundwaterImg,
    imageAlt: 'Subsurface aquifer recharge and urban groundwater sensing station',
    meta: 'Station level · Depth below ground (m bgl)',
    summary:
      'Tracks how deep borewell water sits underground before and after monsoon rains so planners can spot aquifers dropping year over year.',
    plainNote: 'Higher depth numbers mean groundwater has sunk farther down underground.',
  },
  {
    key: 'scarcity',
    number: '02',
    title: 'Water Scarcity',
    route: '/scarcity',
    icon: Gauge,
    image: scarcityFloodImg,
    imageAlt: 'Urban reservoir storage and stormwater canal management view',
    meta: 'City / Six-Reservoir level · Million Litres per Day (MLD)',
    summary:
      'Compares aggregate Chennai six-reservoir outflow against estimated city demand benchmarks to monitor macro water supply gaps.',
    plainNote: 'Evaluated at city / six-reservoir scale—ward-level household demand is not interpolated.',
  },
  {
    key: 'flooding',
    number: '03',
    title: 'Urban Flood Susceptibility',
    route: '/flooding',
    icon: CloudRain,
    image: heroWaterImg,
    imageAlt: 'Coastal city waterways and drainage infrastructure at dusk',
    meta: 'Zone & Ward level · Structural susceptibility index',
    summary:
      'Maps low-lying neighborhoods, drainage capacity, and paved runoff surfaces to identify where heavy rain naturally collects.',
    plainNote: 'Highlights structural flood-prone zones—not a live hourly storm forecast.',
  },
  {
    key: 'contamination',
    number: '04',
    title: 'Water Contamination',
    route: '/contamination',
    icon: FlaskConical,
    image: waterQualityImg,
    imageAlt: 'Clean analytical water quality monitoring and clarity screening',
    meta: 'Station level · pH, TDS, turbidity & coliform checks',
    summary:
      'Monitors physical and biological water-quality measurements with strict lab provenance—never declaring water safe without verified tests.',
    plainNote: 'Every sample shows whether a certified laboratory actually confirmed the reading.',
  },
];

const PREVIEW_DEPTH_SERIES = [
  { month: 'Jan', depth_m_bgl: 11.4 },
  { month: 'Mar', depth_m_bgl: 12.6 },
  { month: 'May', depth_m_bgl: 14.3 },
  { month: 'Jul', depth_m_bgl: 13.8 },
  { month: 'Sep', depth_m_bgl: 12.1 },
  { month: 'Nov', depth_m_bgl: 9.7 },
];

const PREVIEW_SUPPLY_DEMAND = [
  { period: 'Jan', supply: 910, demand: 965 },
  { period: 'Mar', supply: 845, demand: 980 },
  { period: 'May', supply: 760, demand: 1010 },
  { period: 'Nov', supply: 990, demand: 965 },
];

const MILESTONES = [
  {
    phase: 'Step 01',
    title: 'Every Source Recorded',
    description:
      'Field data carries its publisher, collection date, location scale, and licence so placeholder samples never mix with real records.',
  },
  {
    phase: 'Step 02',
    title: 'Anchored to Chennai',
    description:
      'Centered on Greater Chennai Corporation zones and stations using standard EPSG:4326 map coordinates, ready to expand to more cities.',
  },
  {
    phase: 'Step 03',
    title: 'Four Focused Predictors',
    description:
      'Groundwater, scarcity, flood susceptibility, and contamination stay separate so each issue uses the right physical features.',
  },
  {
    phase: 'Step 04',
    title: 'Clear Human-First Risk',
    description:
      'Scores from 0.00 to 1.00 group into simple Low, Moderate, High, and Critical bands, with confidence shown only when validated.',
  },
];

export default function LandingPage() {
  const [previewModule, setPreviewModule] = useState('groundwater');
  const [openDropdown, setOpenDropdown] = useState(null);

  const activeProgram = PROGRAMS.find((p) => p.key === previewModule) || PROGRAMS[0];

  return (
    <div className="min-h-screen bg-[#050C1A] text-[#F4F8FF]">
      {/* Top Study Area Notice Bar */}
      <div className="border-b border-white/10 bg-[#081529] px-4 py-2 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-sm border border-[#28D7FF]/30 bg-[#1677FF]/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#28D7FF]">
              Study Area
            </span>
            <p className="text-[#D4E2F4]">
              <strong className="font-medium text-[#F4F8FF]">Chennai, Tamil Nadu:</strong> Active
              Greater Chennai Corporation reference platform (Phase 2 mock-adapter preview).
            </p>
          </div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 font-medium text-[#28D7FF] transition-colors hover:text-white"
          >
            <span>Inspect data provenance</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050C1A]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logoUrl} alt="JALNETRA emblem" className="h-8 w-8" />
            <span className="text-base font-medium tracking-[-0.02em] text-[#F4F8FF]">
              JALNETRA<sup className="ml-0.5 text-[10px] text-[#7E95B3]">®</sup>
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-sm font-normal text-[#C8D6E8] md:flex"
          >
            <a href="#mission" className="transition-colors hover:text-[#28D7FF]">
              Why It Matters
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
                className="inline-flex items-center gap-1 transition-colors hover:text-[#28D7FF]"
              >
                <span>Modules</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              </button>
              {openDropdown === 'programs' && (
                <div className="absolute left-0 top-full w-72 pt-2">
                  <div className="rounded border border-white/15 bg-[#0B172C] p-2 shadow-2xl">
                    {PROGRAMS.map((prog) => (
                      <Link
                        key={prog.route}
                        to={prog.route}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded px-3 py-2 text-xs text-[#C8D6E8] transition-colors hover:bg-[#13294B] hover:text-white"
                      >
                        <span className="block font-medium text-[#F4F8FF]">{prog.title}</span>
                        <span className="mt-0.5 block text-[11px] text-[#7E95B3]">
                          {prog.meta}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <a href="#geospatial" className="transition-colors hover:text-[#28D7FF]">
              Live Chennai Map
            </a>
            <a href="#insights" className="transition-colors hover:text-[#28D7FF]">
              Live Visuals
            </a>
            <a href="#process" className="transition-colors hover:text-[#28D7FF]">
              How It Works
            </a>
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
              className="inline-flex items-center gap-2 rounded-full bg-[#1677FF] px-5 py-2.5 text-xs font-medium text-white shadow-[0_0_24px_rgba(22,119,255,0.35)] transition-all hover:bg-[#28D7FF] hover:text-[#050C1A]"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* SECTION 1: DEEP-OCEAN ATMOSPHERIC HERO */}
      <section className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden bg-[#050C1A]">
        <div className="absolute inset-0 z-0">
          <img
            src={heroWaterImg}
            alt="Chennai coastal urban water system aerial view"
            className="h-full w-full object-cover opacity-30 mix-blend-luminosity"
          />
          <div className="absolute inset-0 opacity-85">
            <DarkVeil
              color="#1677FF"
              speed={0.45}
              scale={1}
              rotation={0}
              flow={1}
              warp={0}
              variation={0}
              sheen={0}
              glow={0.4}
              brightness={0.95}
              grain={0.03}
              quality={0.5}
              fade={0.15}
              opacity={0.85}
              mouseInteraction
              mouseStrength={1}
              intro
              lightMode={false}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#050C1A]/65 via-[#050C1A]/50 to-[#050C1A]" />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#28D7FF]/30 bg-[#0B172C]/75 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#28D7FF]">
              India Water Intelligence Initiative
            </p>

            <h1 className="text-4xl font-normal leading-[1.06] tracking-[-0.04em] text-[#F4F8FF] sm:text-6xl lg:text-[4.25rem]">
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
              <span className="mt-2 block text-[#A8BCD6]">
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
                  Understand it before crisis hits.
                </ScrambledText>
              </span>
            </h1>

            <p className="max-w-2xl text-base font-normal leading-[1.6] text-[#C8D6E8] sm:text-lg">
              JALNETRA translates underground borewell depths, city pipe supply gaps, flood-prone
              streets, and water contamination checks into plain-English clarity—starting with
              Chennai, Tamil Nadu.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#28D7FF] px-6 py-3 text-sm font-medium text-[#050C1A] shadow-[0_0_30px_rgba(40,215,255,0.3)] transition-all hover:bg-white"
              >
                <span>Open Dashboard Console</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0B172C]/65 px-6 py-3 text-sm font-normal text-[#F4F8FF] transition-colors hover:border-[#28D7FF] hover:text-[#28D7FF]"
              >
                <MapPin className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
                <span>Explore Live Chennai Map</span>
              </Link>
            </div>
          </div>

          {/* Framed Visual Card Right */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded border border-white/15 bg-[#0B172C]/85 shadow-2xl backdrop-blur-md">
              <div className="relative h-56 overflow-hidden">
                <img
                  src={heroWaterImg}
                  alt="Urban coastal canal and reservoir infrastructure in Chennai"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B172C] via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px]">
                  <span className="rounded-sm border border-[#28D7FF]/40 bg-[#050C1A]/85 px-2 py-0.5 font-mono text-[#28D7FF]">
                    GCC · 13.08°N, 80.27°E
                  </span>
                  <span className="rounded-sm border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-amber-300">
                    MOCK ADAPTER MODE
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 p-4 text-xs">
                <div className="pr-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#7E95B3]">
                    City Focus
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#F4F8FF]">Chennai City</p>
                  <p className="mt-0.5 text-[11px] text-[#A8BCD6]">4 core water risks tracked</p>
                </div>
                <div className="pl-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#7E95B3]">
                    Transparency Rule
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#28D7FF]">Zero Guesswork</p>
                  <p className="mt-0.5 text-[11px] text-[#A8BCD6]">Confidence stays null until proven</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 bg-[#050C1A]/75">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#7E95B3] sm:px-6">
            <span>Reference Jurisdiction: Greater Chennai Corporation (GCC)</span>
            <span>GeoJSON Exchange: EPSG:4326 · Provisional Scale 0.00–1.00</span>
          </div>
        </div>
      </section>

      {/* SECTION 2: WHY IT MATTERS (Deep Ocean Surface) */}
      <section id="mission" className="border-t border-white/10 bg-[#071224] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                  Why Water Intelligence Matters
                </p>
                <h2 className="mt-4 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F4F8FF] sm:text-4xl">
                  <ScrambledText intro={false} clickBurst>
                    Built for engineers and everyday citizens alike.
                  </ScrambledText>
                </h2>
              </div>

              <div className="space-y-8 lg:col-span-7">
                <p className="text-base leading-[1.65] text-[#C8D6E8] sm:text-lg">
                  Water crises rarely come from a single problem. Aquifers dry up during summer,
                  heavy monsoon rains stall in low streets, and supply pipes fall short in growing
                  suburbs. JALNETRA organizes these four signals clearly so anyone—from municipal
                  officers to residents—can see what is happening and why.
                </p>

                <div className="grid grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
                  <div className="ocean-panel rounded p-5">
                    <p className="text-2xl font-normal tracking-[-0.03em] text-[#28D7FF]">
                      4 Modules
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A8BCD6]">
                      Groundwater, scarcity, drainage flood risk, and water quality side by side.
                    </p>
                  </div>
                  <div className="ocean-panel rounded p-5">
                    <p className="text-2xl font-normal tracking-[-0.03em] text-[#F4F8FF]">
                      Honest Scale
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A8BCD6]">
                      Always shows whether data belongs to a single station or an entire city zone.
                    </p>
                  </div>
                  <div className="ocean-panel rounded p-5">
                    <p className="text-2xl font-normal tracking-[-0.03em] text-[#F4F8FF]">
                      Plain Language
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A8BCD6]">
                      Every scientific metric is paired with an everyday explanation of what it means.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 3: CORE MODULES WITH REAL IMAGERY */}
      <section id="programs" className="border-t border-white/10 bg-[#050C1A] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 pb-12 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                  Four Intelligence Modules
                </p>
                <h2 className="mt-3 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F4F8FF] sm:text-4xl">
                  Explore Chennai’s complete water picture
                </h2>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#28D7FF] hover:underline"
              >
                <span>Open interactive dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {PROGRAMS.map(
              (
                { key, number, title, route, icon: Icon, image, imageAlt, meta, summary, plainNote },
                idx
              ) => (
                <RevealOnScroll key={key} delay={idx * 70}>
                  <Link
                    to={route}
                    className="group ocean-panel flex h-full flex-col overflow-hidden rounded transition-all hover:border-[#28D7FF]/50 hover:shadow-[0_12px_40px_rgba(22,119,255,0.16)]"
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={image}
                        alt={imageAlt}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B172C] via-[#0B172C]/35 to-transparent" />
                      <div className="absolute left-4 top-4 flex items-center gap-2">
                        <span className="rounded-sm bg-[#050C1A]/85 px-2 py-0.5 font-mono text-[11px] text-[#28D7FF]">
                          {number}
                        </span>
                        <span className="rounded-sm border border-white/15 bg-[#050C1A]/75 px-2 py-0.5 text-[11px] text-[#C8D6E8]">
                          {meta}
                        </span>
                      </div>
                      <span className="absolute bottom-3 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#050C1A]/85 text-[#28D7FF] transition-colors group-hover:border-[#28D7FF] group-hover:bg-[#1677FF] group-hover:text-white">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <h3 className="text-xl font-medium tracking-[-0.02em] text-[#F4F8FF] group-hover:text-[#28D7FF]">
                          {title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#C8D6E8]">{summary}</p>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                        <span className="text-[#7E95B3]">{plainNote}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#28D7FF]">
                          <span>Inspect</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </Link>
                </RevealOnScroll>
              )
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: LIVE INTERACTIVE CHENNAI MAP */}
      <section id="geospatial" className="border-t border-white/10 bg-[#071224] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                  Live Chennai Spatial Map
                </p>
                <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F4F8FF] sm:text-4xl">
                  See real Chennai satellite geography &amp; risk pins
                </h2>
                <p className="text-sm leading-[1.65] text-[#C8D6E8]">
                  Switch between Satellite, Voyager, Streets, and Night layers right on the map.
                  Click any demo Chennai station pin to view exact coordinates and mock readings.
                  Verified GCC ward boundaries connect in Phase 4 without fabricated polygons.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {PROGRAMS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setPreviewModule(p.key)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${previewModule === p.key
                        ? 'border-[#28D7FF] bg-[#1677FF]/25 text-[#28D7FF]'
                        : 'border-white/15 bg-[#0B172C] text-[#A8BCD6] hover:border-[#28D7FF]/50 hover:text-white'
                        }`}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>

                <div className="ocean-panel rounded p-4 text-xs">
                  <p className="font-medium text-[#F4F8FF]">{activeProgram.title}</p>
                  <p className="mt-1 text-[#A8BCD6]">{activeProgram.plainNote}</p>
                </div>

                <div className="pt-1">
                  <Link
                    to="/map"
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#28D7FF] hover:underline"
                  >
                    <span>Open full interactive Risk Map workspace</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <ChennaiRiskMap activeModule={previewModule} heightPx={400} />
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE VISUAL GRAPHS FOR EVERY HUMAN */}
      <section id="insights" className="border-t border-white/10 bg-[#050C1A] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 pb-10 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                  Visual Clarity · Demo Signals (Mock)
                </p>
                <h2 className="mt-3 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F4F8FF] sm:text-4xl">
                  Numbers you can grasp in seconds
                </h2>
              </div>
              <span className="rounded-sm border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-[11px] text-amber-300">
                Illustrative Preview Only (Sample Pattern · Not Real Readings · is_mock: true)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="ocean-panel rounded p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-medium text-[#F4F8FF]">
                      How Borewell Depth Changes Across Seasons
                    </h3>
                    <p className="mt-1 text-xs text-[#A8BCD6]">
                      Dry summer months push water deeper underground; November monsoon refills it.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#28D7FF]">m bgl</span>
                </div>
                <TrendChart
                  data={PREVIEW_DEPTH_SERIES}
                  xKey="month"
                  yUnit="m"
                  series={[{ dataKey: 'depth_m_bgl', name: 'Depth Below Ground (m)', color: '#28D7FF' }]}
                  height={240}
                />
              </div>

              <div className="ocean-panel rounded p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-medium text-[#F4F8FF]">
                      City Macro Supply vs. Demand Pattern (Illustrative)
                    </h3>
                    <p className="mt-1 text-xs text-[#A8BCD6]">
                      Sample pattern comparing city reservoir outflow against demand benchmarks in MLD.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#28D7FF]">MLD (Mock Preview)</span>
                </div>
                <TrendChart
                  type="bar"
                  data={PREVIEW_SUPPLY_DEMAND}
                  xKey="period"
                  yUnit="MLD"
                  series={[
                    { dataKey: 'supply', name: 'Sample Supply (MLD)', color: '#28D7FF' },
                    { dataKey: 'demand', name: 'Sample Demand (MLD)', color: '#1677FF' },
                  ]}
                  height={240}
                />
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 6: HOW IT WORKS */}
      <section id="process" className="border-t border-white/10 bg-[#071224] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#28D7FF]">
                Scientific Integrity First
              </p>
              <h2 className="mt-3 text-3xl font-normal leading-[1.15] tracking-[-0.03em] text-[#F4F8FF] sm:text-4xl">
                From sensor readings to honest city decisions
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {MILESTONES.map((item) => (
                <div key={item.phase} className="ocean-panel rounded p-6 space-y-3">
                  <span className="font-mono text-xs font-medium text-[#28D7FF]">
                    {item.phase}
                  </span>
                  <h3 className="text-base font-medium tracking-[-0.02em] text-[#F4F8FF]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A8BCD6]">{item.description}</p>
                </div>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 7: CLOSING CTA */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#050C1A] py-24 text-center">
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
          <RevealOnScroll>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#28D7FF]">
              Ready to Inspect
            </p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.12] tracking-[-0.03em] text-[#F4F8FF] sm:text-5xl">
              Step into the Chennai Water Intelligence Console.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#C8D6E8]">
              Inspect real-time satellite maps, clear charts, scenario estimators, alert queues,
              and provenance-tagged CSV or JSON reports.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#28D7FF] px-7 py-3 text-sm font-medium text-[#050C1A] transition-colors hover:bg-white"
              >
                <span>Enter Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/reports"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-3 text-sm text-[#F4F8FF] transition-colors hover:border-[#28D7FF] hover:text-[#28D7FF]"
              >
                <span>View Reports</span>
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 4-COLUMN FOOTER */}
      <footer className="border-t border-white/10 bg-[#050C1A] py-14 text-xs text-[#7E95B3]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={logoUrl} alt="JALNETRA emblem" className="h-7 w-7" />
              <span className="text-sm font-medium text-[#F4F8FF]">JALNETRA®</span>
            </div>
            <p className="leading-relaxed">
              AI-Powered Urban Water Crisis Prediction System. Built with strict spatial and
              scientific provenance.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-medium text-[#F4F8FF]">Workspace</p>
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
            <p className="font-medium text-[#F4F8FF]">Intelligence Modules</p>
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
            <p className="font-medium text-[#F4F8FF]">Configuration</p>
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
