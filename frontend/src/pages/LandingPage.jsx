import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Layers, MapPin } from 'lucide-react';
import { useChennaiStoryData } from '../hooks/useChennaiStoryData';
import { usePreferences } from '../context/PreferencesContext';
import { isReducedMotionPreferred } from '../motion/motionTokens';
import {
  CHENNAI_OVERVIEW_BOUNDS,
  LAYER_STYLE_PALETTE,
  extractFeatureBounds,
  findFeatureByLocationId,
} from '../components/map/mapCamera';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import DocumentarySceneMedia from '../components/story/DocumentarySceneMedia';
import DocumentaryChapter from '../components/story/DocumentaryChapter';
import { DOCUMENTARY_MEDIA } from '../data/storyMedia';
import ScrambledText from '../components/effects/ScrambledText';
import logoUrl from '../assets/logo.svg';
import { formatDateTime } from '../utils/formatters';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

const CHAPTERS = [
  { key: 'opening', num: '00', label: 'Chennai' },
  { key: 'groundwater', num: '01', label: 'Groundwater' },
  { key: 'scarcity', num: '02', label: 'Scarcity' },
  { key: 'flooding', num: '03', label: 'Flooding' },
  { key: 'contamination', num: '04', label: 'Quality' },
  { key: 'overview', num: '05', label: 'Unified' },
];

const ALL_SYSTEM_LAYERS = [
  { key: 'flooding', label: 'GCC Zones & Terrain' },
  { key: 'gwr_blocks', label: 'CGWB GWR Blocks' },
  { key: 'rivers', label: 'Chennai Waterways' },
  { key: 'groundwater', label: 'Groundwater Stations' },
  { key: 'contamination', label: 'Water Quality Stations' },
  { key: 'hotspots', label: '2015/2020 Hotspots' },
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

  const story = useChennaiStoryData();
  const storyRootRef = useRef(null);
  const progressBarRef = useRef(null);

  const [activeScene, setActiveScene] = useState('opening');
  const [activeStageMode, setActiveStageMode] = useState('film');
  const [selectedGwId, setSelectedGwId] = useState('');
  const [selectedWqId, setSelectedWqId] = useState('');
  const [overviewLayers, setOverviewLayers] = useState([
    'flooding',
    'gwr_blocks',
    'rivers',
    'groundwater',
    'contamination',
    'hotspots',
  ]);
  const [layersCacheByModule, setLayersCacheByModule] = useState({});

  const handleLayersLoaded = useCallback(({ layersByModule }) => {
    if (!layersByModule) return;
    setLayersCacheByModule((prev) => ({ ...prev, ...layersByModule }));
  }, []);

  // Verified backend selectors (never fabricated numbers)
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

  // IntersectionObserver for (scene, film/map beat) + GSAP ScrollTrigger scrubbed reading rail
  useEffect(() => {
    const root = storyRootRef.current;
    if (!root) return undefined;

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const triggers = root.querySelectorAll('[data-scene-trigger]');
      observer = new IntersectionObserver(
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
            const nextKey = best.target.getAttribute('data-scene-key');
            const nextStage = best.target.getAttribute('data-stage-mode');
            if (nextKey) setActiveScene(nextKey);
            if (nextStage === 'film' || nextStage === 'map') {
              setActiveStageMode(nextStage);
            }
          }
        },
        { threshold: [0.25, 0.55, 0.8], rootMargin: '-12% 0px -22% 0px' }
      );
      triggers.forEach((node) => observer.observe(node));
    }

    let gsapCtx = null;
    if (!reducedMotion && progressBarRef.current) {
      gsapCtx = gsap.context(() => {
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.2,
          },
        });
      }, storyRootRef);
    }

    return () => {
      observer?.disconnect();
      gsapCtx?.revert();
    };
  }, [reducedMotion]);

  const scrollToTrigger = useCallback(
    (sceneKey, stageMode = 'film') => {
      setActiveScene(sceneKey);
      setActiveStageMode(stageMode);
      const selector = `[data-scene-trigger="${sceneKey}:${stageMode}"]`;
      const el =
        storyRootRef.current?.querySelector(selector) ||
        storyRootRef.current?.querySelector(`[data-scene="${sceneKey}"]`);
      el?.scrollIntoView?.({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    },
    [reducedMotion]
  );

  // Derive live choreographed map layer/camera state from activeScene
  const mapSceneState = useMemo(() => {
    if (activeScene === 'groundwater') {
      const gwFeats = layersCacheByModule.groundwater?.features || [];
      const targetFeat = featuredGwStation
        ? findFeatureByLocationId(gwFeats, featuredGwStation.location_id)
        : null;
      const bounds = extractFeatureBounds(targetFeat);
      return {
        visibleModules: ['groundwater', 'gwr_blocks'],
        layerOpacities: { groundwater: 1, gwr_blocks: 0.42 },
        basemap: 'dark',
        selectedId: featuredGwStation?.location_id,
        cameraTarget: bounds
          ? { center: bounds.center, zoom: 13, duration: 1.15, _scene: `gw-${featuredGwStation?.location_id}` }
          : { center: [13.035, 80.245], zoom: 12, duration: 1.1, _scene: 'gw-city' },
      };
    }

    if (activeScene === 'scarcity') {
      return {
        visibleModules: ['scarcity', 'rivers'],
        layerOpacities: { scarcity: 0.72, rivers: 0.8 },
        basemap: 'satellite',
        selectedId: undefined,
        cameraTarget: {
          bounds: CHENNAI_OVERVIEW_BOUNDS,
          maxZoom: 11,
          duration: 1.2,
          _scene: 'scarcity-city',
        },
      };
    }

    if (activeScene === 'flooding') {
      const flFeats = layersCacheByModule.flooding?.features || [];
      const targetFeat = featuredFloodZone
        ? findFeatureByLocationId(flFeats, featuredFloodZone.location_id)
        : null;
      const bounds = extractFeatureBounds(targetFeat);
      return {
        visibleModules: ['flooding', 'rivers', 'hotspots'],
        layerOpacities: { flooding: 0.82, rivers: 0.9, hotspots: 0.9 },
        basemap: 'dark',
        selectedId: featuredFloodZone?.location_id,
        cameraTarget:
          bounds && !bounds.isPoint
            ? { bounds: bounds.bounds, maxZoom: 13, duration: 1.15, _scene: `fl-${featuredFloodZone?.location_id}` }
            : { bounds: CHENNAI_OVERVIEW_BOUNDS, maxZoom: 12, duration: 1.1, _scene: 'fl-city' },
      };
    }

    if (activeScene === 'contamination') {
      const wqFeats = layersCacheByModule.contamination?.features || [];
      const targetFeat = featuredWqSample
        ? findFeatureByLocationId(wqFeats, featuredWqSample.location_id)
        : null;
      const bounds = extractFeatureBounds(targetFeat);
      return {
        visibleModules: ['contamination', 'rivers'],
        layerOpacities: { contamination: 1, rivers: 0.55 },
        basemap: 'dark',
        selectedId: featuredWqSample?.location_id,
        cameraTarget: bounds
          ? { center: bounds.center, zoom: 13, duration: 1.15, _scene: `wq-${featuredWqSample?.location_id}` }
          : { center: [13.065, 80.235], zoom: 12, duration: 1.1, _scene: 'wq-city' },
      };
    }

    if (activeScene === 'overview') {
      return {
        visibleModules: overviewLayers.length > 0 ? overviewLayers : ['flooding'],
        layerOpacities: {
          flooding: 0.45,
          gwr_blocks: 0.35,
          rivers: 0.85,
          groundwater: 0.95,
          contamination: 0.95,
          hotspots: 0.8,
        },
        basemap: 'satellite',
        selectedId: undefined,
        cameraTarget: {
          bounds: CHENNAI_OVERVIEW_BOUNDS,
          maxZoom: 11,
          duration: 1.25,
          _scene: 'unified-overview',
        },
      };
    }

    return {
      visibleModules: ['flooding', 'rivers'],
      layerOpacities: { flooding: 0.38, rivers: 0.72 },
      basemap: 'dark',
      selectedId: undefined,
      cameraTarget: {
        bounds: CHENNAI_OVERVIEW_BOUNDS,
        maxZoom: 11,
        duration: 1.1,
        _scene: 'opening-chennai',
      },
    };
  }, [
    activeScene,
    featuredGwStation,
    featuredFloodZone,
    featuredWqSample,
    overviewLayers,
    layersCacheByModule,
  ]);

  const toggleOverviewLayer = (layerKey) => {
    setOverviewLayers((prev) =>
      prev.includes(layerKey)
        ? prev.filter((k) => k !== layerKey)
        : [...prev, layerKey]
    );
  };

  return (
    <div className="min-h-screen bg-[#040914] text-[#F4F8FF]">
      {/* Fixed Minimal Editorial Navigation Bar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-[#040914]/82 backdrop-blur-md">
        <div
          ref={progressBarRef}
          aria-hidden="true"
          className="h-[2px] w-full origin-left scale-x-0 bg-[#28D7FF]"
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
            <span className="ml-2 border border-white/10 px-1.5 py-0.5 text-[9px] text-[#9BB0CC]">
              {activeStageMode === 'map' ? 'GEO-PROOF' : 'DOCUMENTARY'}
            </span>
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
              className="inline-flex items-center gap-1.5 border border-[#28D7FF]/50 bg-[#28D7FF]/12 px-3.5 py-1.5 text-xs font-medium text-[#F4F8FF] transition-colors duration-150 hover:bg-[#28D7FF]/22"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Six-Chapter Documentary + Geospatial Story Container */}
      <main ref={storyRootRef} className="relative">
        {/* Desktop Sticky Visual Stage: Crossfades Documentary Film <-> Live Chennai Map */}
        <div className="hidden lg:sticky lg:top-0 lg:z-0 lg:block lg:h-screen lg:w-full lg:overflow-hidden">
          {/* Layer 0: Single Persistent Choreographed Chennai GIS Map */}
          <div
            aria-label="Interactive Chennai water intelligence map"
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${activeStageMode === 'map' ? 'opacity-100' : 'opacity-25'
              }`}
          >
            <ChennaiRiskMap
              visibleModules={mapSceneState.visibleModules}
              layerOpacities={mapSceneState.layerOpacities}
              focusBasemap={mapSceneState.basemap}
              selectedLocation={mapSceneState.selectedId}
              cameraTarget={mapSceneState.cameraTarget}
              autoFocusSelected={false}
              allowDataModeSwitch={false}
              hideControls={activeStageMode !== 'map'}
              heightPx={null}
              heightClass="h-full w-full"
              onLayersLoaded={handleLayersLoaded}
            />
            {/* Soft left edge gradient so foreground real-data rail reads effortlessly over the map */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[34rem] bg-gradient-to-r from-[#040914] via-[#040914]/82 to-transparent"
            />
          </div>

          {/* Layer 1: Smooth crossfading Documentary Film Stack (lazy + preloads immediate next scene without display:none blocking) */}
          <div
            className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out ${activeStageMode === 'film' ? 'opacity-100' : 'opacity-0'
              }`}
          >
            {CHAPTERS.map((chap, idx) => {
              const chapMedia = DOCUMENTARY_MEDIA[chap.key];
              if (!chapMedia) return null;
              const isCurrent = chap.key === activeScene;
              const isImmediateNext = idx === activeChapterIndex + 1;
              if (!isCurrent && !isImmediateNext) return null;
              return (
                <div
                  key={chap.key}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    isCurrent ? 'z-10 opacity-100' : 'z-0 opacity-0'
                  }`}
                >
                  <DocumentarySceneMedia
                    media={chapMedia}
                    isActive={isCurrent && activeStageMode === 'film'}
                    isNext={isImmediateNext}
                    isDataRevealed={activeStageMode === 'map'}
                    reducedMotion={reducedMotion}
                  />
                </div>
              );
            })}
          </div>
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
                onClick={() => scrollToTrigger(chap.key, 'film')}
                title={`${chap.num} · ${chap.label}`}
                aria-current={active ? 'step' : undefined}
                className={`group flex items-center justify-end gap-2 text-[10px] tracking-[0.14em] transition-opacity duration-150 ${active ? 'opacity-100 text-[#F4F8FF]' : 'opacity-50 text-[#8DA3C0] hover:opacity-90'
                  }`}
              >
                <span className="hidden uppercase group-hover:inline xl:inline">
                  {chap.label}
                </span>
                <span
                  className={`h-2 w-2 rounded-full border transition-colors ${active
                    ? 'border-[#28D7FF] bg-[#28D7FF]'
                    : 'border-white/35 bg-transparent'
                    }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Scrolling Narrative Column overlapping sticky desktop stage (pointer-events-none preserves right-half live map interaction) */}
        <div className="relative z-10 mx-auto max-w-[1440px] pt-14 lg:pointer-events-none lg:-mt-[100vh] lg:pt-0">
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
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.dashboard?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            onJumpNext={() => scrollToTrigger('groundwater', 'film')}
            heroSlot={
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#28D7FF]">
                <ScrambledText>WATER IS OUR FUTURE.</ScrambledText>
              </p>
            }
            scienceTitle="Verified Geography, Not Fabricated Models"
            scienceExplanation="Every figure in this walkthrough comes directly from PostGIS station measurements, Greater Chennai Corporation ward geometry, and agency water archives—keeping historical telemetry separate from future ML predictions."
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
            caution="Documentary clips establish real visual context only; all mapped shapes and numerical records derive strictly from verified database inventories."
            consoleLink="/dashboard"
            consoleLabel="Open Executive Overview"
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
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.groundwater?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            onJumpNext={() => scrollToTrigger('scarcity', 'film')}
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
                    Inspect verified CGWB station ({gwComparisons.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {gwComparisons.slice(0, 6).map((st) => {
                      const active = featuredGwStation?.location_id === st.location_id;
                      return (
                        <button
                          key={st.location_id}
                          type="button"
                          onClick={() => {
                            setSelectedGwId(st.location_id);
                            scrollToTrigger('groundwater', 'map');
                          }}
                          className={`border px-2 py-1 text-[11px] transition-colors duration-150 ${active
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
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.reservoirs?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            onJumpNext={() => scrollToTrigger('flooding', 'film')}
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
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.flooding?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            onJumpNext={() => scrollToTrigger('contamination', 'film')}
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
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.contamination?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            onJumpNext={() => scrollToTrigger('overview', 'map')}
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
          />

          {/* CHAPTER 05 — UNIFIED CHENNAI */}
          <DocumentaryChapter
            chapterId="overview"
            indexLabel="05"
            domainLabel="Unified Basin View · Four Modules"
            problemTitle="All four urban water pressures share one hydro-geographic basin."
            problemLine="Zooming out unites groundwater wells, six metropolitan reservoirs, terrain flood corridors, and quality stations on a single honest coordinate plane."
            media={DOCUMENTARY_MEDIA.overview}
            isActiveScene={activeScene === 'overview'}
            isNextScene={activeScene === 'contamination'}
            activeStageMode={activeStageMode}
            reducedMotion={reducedMotion}
            isMock={Boolean(story.dashboard?.is_mock)}
            isOfflineFallback={isOfflineFallback}
            onInspectMap={(id) => scrollToTrigger(id, 'map')}
            onReturnToFilm={(id) => scrollToTrigger(id, 'film')}
            scienceTitle="Explore Connected PostGIS Layers"
            scienceExplanation="Toggle each verified basin layer directly on the Chennai canvas or launch the full operational workspace for pagination, RBAC alert triage, and CSV/JSON historical exports."
            selectorSlot={
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#7E96B5]">
                  <Layers className="h-3 w-3 text-[#28D7FF]" aria-hidden="true" />
                  <span>Toggle Verified Basin Layers</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SYSTEM_LAYERS.map((layer) => {
                    const active = overviewLayers.includes(layer.key);
                    const colorHex = LAYER_STYLE_PALETTE[layer.key]?.stroke || '#28D7FF';
                    return (
                      <button
                        key={layer.key}
                        type="button"
                        onClick={() => toggleOverviewLayer(layer.key)}
                        className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] transition-colors duration-150 ${active
                          ? 'border-white/30 bg-white/[0.08] text-[#F4F8FF]'
                          : 'border-white/10 text-[#7E96B5] hover:text-white'
                          }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: active ? colorHex : '#3B4C63' }}
                          aria-hidden="true"
                        />
                        <span>{layer.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            }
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
          />
        </div>

        {/* Mobile Interactive Basin Map Section (< lg only — avoids pinned mobile scroll lock) */}
        <section
          aria-label="Mobile interactive Chennai basin map"
          className="border-t border-white/[0.08] bg-[#040914] px-4 py-10 lg:hidden"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#28D7FF]">
                Interactive PostGIS Canvas
              </p>
              <h2 className="text-lg font-normal text-[#F4F8FF]">
                Explore Chennai Basin Layers
              </h2>
            </div>
            <Link
              to="/map"
              className="text-xs font-medium text-[#28D7FF] hover:underline"
            >
              Fullscreen Map
            </Link>
          </div>
          <div className="h-[52vh] min-h-[320px] overflow-hidden border border-white/15">
            <ChennaiRiskMap
              visibleModules={overviewLayers}
              layerOpacities={{
                flooding: 0.45,
                gwr_blocks: 0.35,
                rivers: 0.85,
                groundwater: 0.95,
                contamination: 0.95,
                hotspots: 0.8,
              }}
              focusBasemap="dark"
              cameraTarget={mapSceneState.cameraTarget}
              autoFocusSelected={false}
              allowDataModeSwitch={false}
              heightPx={null}
              heightClass="h-full w-full"
            />
          </div>
        </section>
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
            <Link to="/dashboard" className="text-[#28D7FF] hover:underline">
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
