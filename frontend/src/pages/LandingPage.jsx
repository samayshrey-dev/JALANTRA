import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { useChennaiStoryData } from '../hooks/useChennaiStoryData';
import { usePreferences } from '../context/PreferencesContext';
import { isReducedMotionPreferred } from '../motion/motionTokens';
import DocumentarySceneMedia from '../components/story/DocumentarySceneMedia';
import DocumentaryChapter from '../components/story/DocumentaryChapter';
import { DOCUMENTARY_MEDIA } from '../data/storyMedia';
import ScrambledText from '../components/effects/ScrambledText';
import logoUrl from '../assets/logo.svg';
import { formatDateTime } from '../utils/formatters';

const CHAPTERS = [
  { key: 'opening', num: '00', label: 'Chennai' },
  { key: 'groundwater', num: '01', label: 'Groundwater' },
  { key: 'scarcity', num: '02', label: 'Scarcity' },
  { key: 'flooding', num: '03', label: 'Flooding' },
  { key: 'contamination', num: '04', label: 'Quality' },
  { key: 'overview', num: '05', label: 'System' },
];

export default function LandingPage() {
  let prefReduced = false;
  try {
    const prefCtx = usePreferences();
    prefReduced = Boolean(prefCtx?.prefs?.reducedMotion);
  } catch {
    prefReduced = false;
  }
  const reducedMotion = isReducedMotionPreferred(prefReduced);

  // Skip heavy GIS GeoJSON preloading on landing so scroll stays fast and lag-free
  const story = useChennaiStoryData({ preloadGis: false });
  const storyRootRef = useRef(null);

  const [activeScene, setActiveScene] = useState('opening');
  const [selectedGwId, setSelectedGwId] = useState('');
  const [selectedWqId, setSelectedWqId] = useState('');

  const gwComparisons = story.groundwater?.comparisons || [];
  const featuredGwStation = useMemo(() => {
    if (gwComparisons.length === 0) return null;
    if (selectedGwId) {
      return gwComparisons.find((s) => s.location_id === selectedGwId) || gwComparisons[0];
    }
    return (
      gwComparisons.find((s) => s.latest_depth_m !== null && s.latest_depth_m !== undefined) ||
      gwComparisons[0]
    );
  }, [gwComparisons, selectedGwId]);

  const reservoirSummary = story.reservoirs?.summary || {};
  const reservoirsList = story.reservoirs?.reservoirs || [];

  const floodFactors = story.flooding?.factors || [];
  const featuredFloodZone = useMemo(() => {
    if (floodFactors.length === 0) return null;
    return (
      [...floodFactors].sort(
        (a, b) =>
          (b.cflows_hazard_overlap_pct ?? -1) - (a.cflows_hazard_overlap_pct ?? -1)
      )[0] || floodFactors[0]
    );
  }, [floodFactors]);

  const wqSamples = story.contamination?.samples || story.contamination?.results || [];
  const featuredWqSample = useMemo(() => {
    if (wqSamples.length === 0) return null;
    if (selectedWqId) {
      return wqSamples.find((s) => s.location_id === selectedWqId) || wqSamples[0];
    }
    return (
      wqSamples.find((s) => s.nitrate_mg_l !== null && s.tds_mg_l !== null) || wqSamples[0]
    );
  }, [wqSamples, selectedWqId]);

  const alertTotalCount = story.alerts?.count ?? story.dashboard?.summary?.active_alerts;
  const datasetList = story.provenance?.results || [];
  const datasetCount = story.provenance?.count ?? (datasetList.length || null);
  const monitoredCount = story.dashboard?.summary?.locations_monitored ?? null;
  const isOfflineFallback = Boolean(story.dashboard?.offline_fallback);

  const activeChapterIndex = useMemo(() => {
    const idx = CHAPTERS.findIndex((c) => c.key === activeScene);
    return idx >= 0 ? idx : 0;
  }, [activeScene]);

  const readingProgressPct = Math.round(((activeChapterIndex + 1) / CHAPTERS.length) * 100);

  // Lightweight IntersectionObserver only (no continuous scroll-scrubbing handlers)
  useEffect(() => {
    const root = storyRootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;

    const nodes = root.querySelectorAll('[data-scene]');
    const observer = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        if (best) {
          const nextKey = best.target.getAttribute('data-scene');
          if (nextKey) setActiveScene(nextKey);
        }
      },
      { threshold: [0.3, 0.6], rootMargin: '-10% 0px -20% 0px' }
    );
    nodes.forEach((n) => observer.observe(n));

    return () => observer.disconnect();
  }, []);

  const jumpToChapter = useCallback(
    (sceneKey) => {
      setActiveScene(sceneKey);
      const el = storyRootRef.current?.querySelector(`[data-scene="${sceneKey}"]`);
      el?.scrollIntoView?.({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    },
    [reducedMotion]
  );

  return (
    <div className="min-h-screen bg-[#040914] text-[#F4F8FF]">
      {/* Fixed Minimal Editorial Navigation Bar (solid translucent fill for smooth compositing) */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-[#040914]/92">
        <div
          aria-hidden="true"
          className="h-[2px] bg-[#28D7FF] transition-[width] duration-200 ease-out"
          style={{ width: `${readingProgressPct}%` }}
        />
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="JALNETRA" className="h-7 w-7" />
            <div className="leading-tight">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#F4F8FF]">
                JALNETRA
              </p>
              <p className="hidden text-[10px] tracking-[0.1em] text-[#7E96B5] sm:block">
                India Water Intelligence Initiative · Chennai
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 font-mono text-[10px] tracking-wider text-[#8DA3C0] md:flex">
            <span className="text-[#28D7FF]">
              {CHAPTERS[activeChapterIndex].num}
            </span>
            <span>/</span>
            <span>05</span>
            <span className="ml-1 uppercase">{CHAPTERS[activeChapterIndex].label}</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/map"
              className="hidden items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[#9BB0CC] transition-colors duration-150 hover:text-white sm:inline-flex"
            >
              <MapPin className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
              <span>GIS Map</span>
            </Link>
            <Link
              to="/login"
              className="hidden text-xs font-medium text-[#9BB0CC] transition-colors duration-150 hover:text-white md:inline-block"
            >
              Sign In
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 border border-[#28D7FF]/55 bg-[#28D7FF]/12 px-3.5 py-1.5 text-xs font-medium text-[#F4F8FF] transition-colors duration-150 hover:bg-[#28D7FF]/22"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Six-Chapter Documentary Storytelling Experience (Maps live inside Console /map & modules) */}
      <main ref={storyRootRef} className="relative">
        {/* Desktop Sticky Documentary Video Backdrop (active + immediate next preloaded cleanly) */}
        <div className="pointer-events-none hidden lg:sticky lg:top-0 lg:z-0 lg:block lg:h-screen lg:w-full lg:overflow-hidden">
          {CHAPTERS.map((chap, idx) => {
            const chapMedia = DOCUMENTARY_MEDIA[chap.key];
            if (!chapMedia) return null;
            const isCurrent = chap.key === activeScene;
            const isImmediateNext = idx === activeChapterIndex + 1;
            if (!isCurrent && !isImmediateNext) return null;
            return (
              <div
                key={chap.key}
                className={`absolute inset-0 transition-opacity duration-300 ease-out ${
                  isCurrent ? 'z-10 opacity-100' : 'z-0 opacity-0'
                }`}
              >
                <DocumentarySceneMedia
                  media={chapMedia}
                  isActive={isCurrent}
                  isNext={isImmediateNext}
                  reducedMotion={reducedMotion}
                />
              </div>
            );
          })}
        </div>

        {/* Right Minimal Chapter Navigation Rail (Desktop lg+) */}
        <nav
          aria-label="Documentary chapters"
          className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2.5 lg:flex"
        >
          {CHAPTERS.map((chap) => {
            const active = activeScene === chap.key;
            return (
              <button
                key={chap.key}
                type="button"
                onClick={() => jumpToChapter(chap.key)}
                title={`${chap.num} · ${chap.label}`}
                aria-current={active ? 'step' : undefined}
                className={`group flex items-center justify-end gap-2 text-[10px] tracking-[0.14em] transition-opacity duration-150 ${
                  active ? 'opacity-100 text-[#F4F8FF]' : 'opacity-50 text-[#8DA3C0] hover:opacity-90'
                }`}
              >
                <span className="hidden uppercase group-hover:inline xl:inline">
                  {chap.label}
                </span>
                <span
                  className={`h-2 w-2 rounded-full border transition-colors ${
                    active
                      ? 'border-[#28D7FF] bg-[#28D7FF]'
                      : 'border-white/35 bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Smooth Scrolling Narrative Flow overlapping sticky documentary backdrop */}
        <div className="relative z-10 mx-auto max-w-[1440px] pt-14 lg:-mt-[100vh] lg:pt-0">
          {/* CHAPTER 00 — CHENNAI */}
          <DocumentaryChapter
            chapterId="opening"
            headingAs="h1"
            indexLabel="00"
            domainLabel="Chennai Study Basin"
            problemTitle="Understand Chennai’s water systems through its geography."
            problemLine="Bounded by the Bay of Bengal and dependent on monsoon catchment across the Palar and Kosasthalaiyar basins, Chennai alternates between acute storage deficits and urban drainage inundation."
            media={DOCUMENTARY_MEDIA.opening}
            isActiveScene={activeScene === 'opening'}
            isNextScene={false}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.dashboard?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onJumpNext={() => jumpToChapter('groundwater')}
            heroSlot={
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#28D7FF]">
                <ScrambledText>WATER IS OUR FUTURE.</ScrambledText>
              </p>
            }
            scienceTitle="Verified Telemetry, Honest Spatial Resolution"
            scienceExplanation="Every reading across JALNETRA originates from PostGIS monitoring inventories, Greater Chennai Corporation ward polygons, and government hydrological records—while interactive GIS layers live inside the operational console."
            facts={[
              {
                label: 'Verified Entities',
                value: monitoredCount != null ? `${monitoredCount} Chennai sites` : 'Loading...',
              },
              {
                label: 'Administrative Grid',
                value: '200 GCC wards · 15 zones',
              },
              {
                label: 'Dataset Registry',
                value: datasetCount != null ? `${datasetCount} verified sources` : '8 provenances',
              },
              {
                label: 'Spatial Exchange',
                value: 'EPSG:4326 · Metric EPSG:32644',
              },
            ]}
            caution="Documentary clips establish visual context only; explore interactive PostGIS layers inside the GIS Risk Map console."
            consoleLink="/dashboard"
            consoleLabel="Open Executive Overview"
            mapLink="/map"
          />

          {/* CHAPTER 01 — GROUNDWATER DEPLETION */}
          <DocumentaryChapter
            chapterId="groundwater"
            indexLabel="01"
            domainLabel="Groundwater Depletion · CGWB Stations"
            problemTitle="Beneath the pavement, aquifer depth drops station by station."
            problemLine="Shallow coastal aquifers sustain neighbourhoods when surface supply tightens, leaving behind falling static water tables measurable only through periodic well observations."
            media={DOCUMENTARY_MEDIA.groundwater}
            isActiveScene={activeScene === 'groundwater'}
            isNextScene={activeScene === 'opening'}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.groundwater?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onJumpNext={() => jumpToChapter('scarcity')}
            scienceTitle={
              featuredGwStation?.location_name
                ? `${featuredGwStation.location_name}: Station Observation`
                : 'How Groundwater Depth (m bgl) Works'
            }
            scienceExplanation={
              featuredGwStation?.latest_depth_m != null
                ? `Water sits ${Number(featuredGwStation.latest_depth_m).toFixed(2)} metres below ground level (m bgl) at ${featuredGwStation.location_name}. Larger m bgl figures indicate water rests deeper beneath the surface.`
                : 'Depth is measured in metres below ground level (m bgl). Larger numbers indicate water rests deeper beneath the surface.'
            }
            selectorSlot={
              gwComparisons.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#7E96B5]">
                    Compare verified CGWB stations ({gwComparisons.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {gwComparisons.slice(0, 6).map((st) => {
                      const active = featuredGwStation?.location_id === st.location_id;
                      return (
                        <button
                          key={st.location_id}
                          type="button"
                          onClick={() => setSelectedGwId(st.location_id)}
                          className={`border px-2 py-1 text-[11px] transition-colors duration-150 ${
                            active
                              ? 'border-[#28D7FF] bg-[#28D7FF]/12 text-[#F4F8FF]'
                              : 'border-white/15 text-[#9BB0CC] hover:border-white/35 hover:text-white'
                          }`}
                        >
                          {st.location_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            }
            facts={[
              {
                label: 'Measured Depth',
                value:
                  featuredGwStation?.latest_depth_m != null
                    ? `${Number(featuredGwStation.latest_depth_m).toFixed(2)} m bgl`
                    : '—',
              },
              {
                label: 'Net Observed Shift',
                value:
                  featuredGwStation?.net_change_m != null
                    ? `${featuredGwStation.net_change_m > 0 ? '+' : ''}${Number(
                        featuredGwStation.net_change_m
                      ).toFixed(2)} m`
                    : '—',
              },
              {
                label: 'Recorded Date',
                value:
                  featuredGwStation?.latest_recorded_at || featuredGwStation?.latest_date
                    ? formatDateTime(
                        featuredGwStation.latest_recorded_at || featuredGwStation.latest_date
                      ).split(',')[0]
                    : '—',
              },
              {
                label: 'Source & Resolution',
                value: `station · ${story.groundwater?.data_source || 'CGWB'}`,
              },
            ]}
            caution="Station-level historical telemetry across 1,334 verified CGWB records. Future aquifer forecasts remain disabled until validated ML integration."
            consoleLink="/groundwater"
            consoleLabel="Explore Groundwater Telemetry"
            mapLink="/map"
          />

          {/* CHAPTER 02 — WATER SCARCITY */}
          <DocumentaryChapter
            chapterId="scarcity"
            indexLabel="02"
            domainLabel="City Reservoir Balance · CMWSSB"
            problemTitle="Six surface reservoirs anchor Chennai’s public supply."
            problemLine="Chembarambakkam, Red Hills, Poondi, Cholavaram, Kannankottai, and Veeranam buffer the city between northeast monsoons—making combined storage a metropolitan signal, not a ward-level metric."
            media={DOCUMENTARY_MEDIA.scarcity}
            isActiveScene={activeScene === 'scarcity'}
            isNextScene={activeScene === 'groundwater'}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.reservoirs?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onJumpNext={() => jumpToChapter('flooding')}
            scienceTitle="Combined Six-Reservoir Capacity & Outflow"
            scienceExplanation={
              reservoirSummary.storage_pct != null
                ? `Across all ${reservoirSummary.reservoir_count ?? 6} monitored reservoirs, stored water currently stands at ${Number(
                    reservoirSummary.storage_pct
                  ).toFixed(1)}% of total ${Number(reservoirSummary.total_capacity_mcft || 0).toLocaleString()} mcft full capacity.`
                : 'Combined storage compares live reservoir volume against full design capacity across the six-reservoir metropolitan network.'
            }
            selectorSlot={
              reservoirsList.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#7E96B5]">
                    Verified CMWSSB Reservoirs ({reservoirsList.length})
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                    {reservoirsList.slice(0, 6).map((res) => (
                      <div key={res.id || res.reservoir || res.name} className="flex justify-between gap-2">
                        <span className="truncate text-[#C9D8EC]">{res.reservoir || res.name}</span>
                        <span className="font-mono text-[#28D7FF]">
                          {res.storage_pct != null ? `${Number(res.storage_pct).toFixed(0)}%` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null
            }
            facts={[
              {
                label: 'Combined Storage',
                value:
                  reservoirSummary.total_storage_mcft != null
                    ? `${Number(reservoirSummary.total_storage_mcft).toLocaleString()} mcft`
                    : '—',
              },
              {
                label: 'Combined Fill',
                value:
                  reservoirSummary.storage_pct != null
                    ? `${Number(reservoirSummary.storage_pct).toFixed(1)}%`
                    : '—',
              },
              {
                label: 'Observed Outflow',
                value:
                  reservoirSummary.total_outflow_mld != null
                    ? `${Number(reservoirSummary.total_outflow_mld).toLocaleString()} MLD`
                    : '—',
              },
              {
                label: 'Scale & Agency',
                value: `city/six-reservoir · ${story.reservoirs?.data_source || 'CMWSSB'}`,
              },
            ]}
            caution="Strictly city/six-reservoir resolution. Household ward-level water demand is never fabricated."
            consoleLink="/scarcity"
            consoleLabel="Inspect Reservoir Balance"
            mapLink="/map"
          />

          {/* CHAPTER 03 — URBAN FLOODING */}
          <DocumentaryChapter
            chapterId="flooding"
            indexLabel="03"
            domainLabel="Static Flood Susceptibility · GCC & CFLOWS"
            problemTitle="Low elevation and choked drainage converge during monsoon cloudbursts."
            problemLine="Coastal plains across Greater Chennai flatten toward the Adyar, Cooum, and Buckingham corridors, concentrating runoff wherever drainage capacity and terrain depression overlap."
            media={DOCUMENTARY_MEDIA.flooding}
            isActiveScene={activeScene === 'flooding'}
            isNextScene={activeScene === 'scarcity'}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.flooding?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onJumpNext={() => jumpToChapter('contamination')}
            scienceTitle={
              featuredFloodZone?.location_name
                ? `${featuredFloodZone.location_name}: Terrain & Drainage Profile`
                : 'Terrain & Stormwater Drainage Factors'
            }
            scienceExplanation="Susceptibility overlays FABDEM terrain elevation, GCC stormwater drain lengths, CFLOWS hazard footprints, and recorded 2015/2020 flood hotspots to locate structurally vulnerable corridors."
            facts={[
              {
                label: 'Zone Mean Elevation',
                value:
                  featuredFloodZone?.elevation_m != null
                    ? `${Number(featuredFloodZone.elevation_m).toFixed(1)} m`
                    : '—',
              },
              {
                label: 'CFLOWS Overlap',
                value:
                  featuredFloodZone?.cflows_hazard_overlap_pct != null
                    ? `${Number(featuredFloodZone.cflows_hazard_overlap_pct).toFixed(1)}% area`
                    : '—',
              },
              {
                label: 'SWD Drain Density',
                value:
                  featuredFloodZone?.drainage_density_km_per_sq_km != null
                    ? `${Number(featuredFloodZone.drainage_density_km_per_sq_km).toFixed(2)} km/km²`
                    : '—',
              },
              {
                label: '2015/2020 Hotspots',
                value:
                  featuredFloodZone?.historical_hotspot_count != null
                    ? `${featuredFloodZone.historical_hotspot_count} recorded sites`
                    : '—',
              },
            ]}
            caution="Static susceptibility mapping only — depicts terrain and historical drainage factors, never live storm forecasts or probability predictions."
            consoleLink="/flooding"
            consoleLabel="Inspect Susceptibility Layers"
            mapLink="/map"
          />

          {/* CHAPTER 04 — WATER CONTAMINATION */}
          <DocumentaryChapter
            chapterId="contamination"
            indexLabel="04"
            domainLabel="Water Quality Monitoring · TN SW GW & CPCB"
            problemTitle="Salinity and nitrate pressure accumulate silently in coastal aquifers."
            problemLine="Seawater intrusion along the Bay of Bengal coast and urban wastewater percolation leave measurable chemical fingerprints captured only at verified sampling stations."
            media={DOCUMENTARY_MEDIA.contamination}
            isActiveScene={activeScene === 'contamination'}
            isNextScene={activeScene === 'flooding'}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.contamination?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onJumpNext={() => jumpToChapter('overview')}
            scienceTitle={
              featuredWqSample?.location_name
                ? `${featuredWqSample.location_name}: Station Screening`
                : 'Station Parameter Readings'
            }
            scienceExplanation="Measurements compare observed Total Dissolved Solids (TDS, mg/L) and Nitrate (mg/L) directly against BIS IS 10500 / CPCB screening thresholds at each station’s true coordinate."
            selectorSlot={
              wqSamples.length > 1 ? (
                <div>
                  <label
                    htmlFor="story-wq-station"
                    className="block text-[10px] uppercase tracking-[0.1em] text-[#7E96B5]"
                  >
                    Inspect water-quality sample ({wqSamples.length} loaded)
                  </label>
                  <select
                    id="story-wq-station"
                    value={featuredWqSample?.location_id || ''}
                    onChange={(e) => setSelectedWqId(e.target.value)}
                    className="mt-1.5 w-full border border-white/15 bg-[#081224] px-2.5 py-1.5 text-xs text-[#F4F8FF] focus:border-[#28D7FF] focus:outline-none"
                  >
                    {wqSamples.slice(0, 12).map((smp, idx) => (
                      <option key={`${smp.location_id}-${idx}`} value={smp.location_id}>
                        {smp.location_name} (
                        {smp.tds_mg_l != null ? `TDS ${Math.round(smp.tds_mg_l)} mg/L` : 'Sample'})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null
            }
            facts={[
              {
                label: 'Observed TDS',
                value:
                  featuredWqSample?.tds_mg_l != null
                    ? `${Number(featuredWqSample.tds_mg_l).toFixed(0)} mg/L`
                    : '—',
              },
              {
                label: 'Observed Nitrate',
                value:
                  featuredWqSample?.nitrate_mg_l != null
                    ? `${Number(featuredWqSample.nitrate_mg_l).toFixed(1)} mg/L`
                    : '—',
              },
              {
                label: 'Sampled On',
                value:
                  featuredWqSample?.sampled_at || featuredWqSample?.recorded_at
                    ? formatDateTime(
                        featuredWqSample.sampled_at || featuredWqSample.recorded_at
                      ).split(',')[0]
                    : '—',
              },
              {
                label: 'Source & Scale',
                value: `station · ${story.contamination?.data_source || 'TN SW GW / CPCB'}`,
              },
            ]}
            caution="Indicator screening only — never claims drinking water is potable or safe without certified microbiological and laboratory testing."
            consoleLink="/contamination"
            consoleLabel="Open Quality & Screening"
            mapLink="/map"
          />

          {/* CHAPTER 05 — UNIFIED CHENNAI */}
          <DocumentaryChapter
            chapterId="overview"
            indexLabel="05"
            domainLabel="Unified System · Operational Workspace"
            problemTitle="All four urban water pressures share one hydro-geographic basin."
            problemLine="Step into the operational console to inspect every verified PostGIS ward polygon, station trend, flood hotspot, screening alert, and dataset export interactively."
            media={DOCUMENTARY_MEDIA.overview}
            isActiveScene={activeScene === 'overview'}
            isNextScene={activeScene === 'contamination'}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.dashboard?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            scienceTitle="Ready in the JALNETRA Operational Console"
            scienceExplanation="Interactive multi-layer Leaflet maps, zone-to-ward drilldowns, role-guarded alert acknowledgment workflows, and historical CSV/JSON exports live inside the workspace."
            facts={[
              {
                label: 'Spatial Entities',
                value: monitoredCount != null ? `${monitoredCount} verified` : '—',
              },
              {
                label: 'Screening Alerts',
                value: alertTotalCount != null ? `${alertTotalCount} BIS alerts` : '—',
              },
              {
                label: 'Provenance Records',
                value: datasetCount != null ? `${datasetCount} datasets` : '—',
              },
              {
                label: 'ML Inference',
                value: 'Isolated (Awaiting Phase 5)',
              },
            ]}
            caution="Every dataset carries explicit source attribution, date, licence, and spatial scale inside the Reports & Provenance console."
            consoleLink="/map"
            consoleLabel="Open Full Interactive Risk Map"
            mapLink="/dashboard"
          />
        </div>
      </main>

      <footer className="relative z-20 border-t border-white/[0.09] bg-[#040914] px-4 py-8 text-xs text-[#8DA3C0] sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-medium text-[#F4F8FF]">
              JALNETRA — Chennai Urban Water Intelligence
            </p>
            <p>
              Verified PostGIS &amp; official agency datasets (EPSG:4326 exchange). Documentary video scenes provide visual context only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/map" className="text-[#28D7FF] hover:underline">
              GIS Risk Map
            </Link>
            <Link to="/dashboard" className="hover:text-white">
              Executive Overview
            </Link>
            <Link to="/alerts" className="hover:text-white">
              Alerts Queue
            </Link>
            <Link to="/reports" className="hover:text-white">
              Provenance &amp; Exports
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
