import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, MapPin } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import ChennaiRiskMap from '../map/ChennaiRiskMap';
import { formatDateTime } from '../../utils/formatters';

const MAP_THEMES = [
  { key: 'groundwater', label: 'Groundwater' },
  { key: 'scarcity', label: 'Water Supply' },
  { key: 'flooding', label: 'Flooding' },
  { key: 'contamination', label: 'Water Quality' },
];

/**
 * Story 6 — Bringing It Together: Interactive Chennai Map (#071725 Deep Navy)
 */
export default function ExploreMapSection({ story }) {
  const [activeTheme, setActiveTheme] = useState('groundwater');
  const [showWaterways, setShowWaterways] = useState(true);
  const [showHotspots, setShowHotspots] = useState(false);
  const [selectedLocId, setSelectedLocId] = useState('');
  const [loadedFeatures, setLoadedFeatures] = useState([]);

  const handleLayersLoaded = useCallback(({ allFeatures }) => {
    if (Array.isArray(allFeatures)) {
      setLoadedFeatures(allFeatures);
    }
  }, []);

  const visibleModules = useMemo(() => {
    const list = [activeTheme];
    if (showWaterways) list.push('rivers');
    if (showHotspots) list.push('hotspots');
    return Array.from(new Set(list));
  }, [activeTheme, showWaterways, showHotspots]);

  const selectableLocations = useMemo(() => {
    const mapById = new Map();
    for (const f of loadedFeatures) {
      const id = f?.properties?.location_id || f?.id;
      const name = f?.properties?.name;
      if (id && name && !mapById.has(id)) {
        mapById.set(id, {
          id,
          name,
          props: f.properties || {},
        });
      }
    }
    return Array.from(mapById.values()).slice(0, 60);
  }, [loadedFeatures]);

  const inspectedRecord = useMemo(() => {
    const activeFeature =
      (selectedLocId &&
        loadedFeatures.find(
          (f) => f?.properties?.location_id === selectedLocId || f?.id === selectedLocId
        )) ||
      loadedFeatures[0] ||
      null;

    const props = activeFeature?.properties || {};
    const locId = props.location_id || activeFeature?.id || selectedLocId;
    const locName = props.name || 'Chennai Monitoring Location';

    if (activeTheme === 'groundwater') {
      const gwMatch =
        (story.groundwater?.comparisons || []).find((g) => g.location_id === locId) ||
        (story.groundwater?.comparisons || [])[0];
      return {
        name: gwMatch?.location_name || locName,
        measured: 'Groundwater depth below surface',
        value:
          gwMatch?.latest_depth_m != null
            ? Number(gwMatch.latest_depth_m).toFixed(2)
            : 'See module view',
        unit: gwMatch?.latest_depth_m != null ? 'metres below ground (m bgl)' : 'station',
        date:
          gwMatch?.latest_recorded_at || gwMatch?.latest_date
            ? formatDateTime(gwMatch.latest_recorded_at || gwMatch.latest_date).split(',')[0]
            : props.dataset_date || 'Archived log',
        source: props.dataset_source || story.groundwater?.data_source || 'CGWB',
      };
    }

    if (activeTheme === 'scarcity') {
      const sum = story.reservoirs?.summary || {};
      return {
        name: props.name || 'Chennai Six-Reservoir Supply Network',
        measured: 'Combined metropolitan reservoir storage',
        value:
          sum.storage_pct != null ? `${Number(sum.storage_pct).toFixed(1)}% full` : 'City supply',
        unit:
          sum.total_storage_mcft != null
            ? `${Number(sum.total_storage_mcft).toLocaleString()} mcft`
            : 'citywide',
        date: props.dataset_date || 'Latest agency record',
        source: props.dataset_source || story.reservoirs?.data_source || 'CMWSSB',
      };
    }

    if (activeTheme === 'flooding') {
      const flMatch =
        (story.flooding?.factors || []).find((fl) => fl.location_id === locId) ||
        (story.flooding?.factors || [])[0];
      return {
        name: flMatch?.location_name || locName,
        measured: 'Land height & flood hazard overlap',
        value:
          flMatch?.elevation_m != null
            ? `${Number(flMatch.elevation_m).toFixed(1)} m (${
                flMatch.cflows_hazard_overlap_pct ?? '—'
              }% CFLOWS)`
            : 'Terrain geometry',
        unit: 'elevation (m) · static susceptibility',
        date: props.dataset_date || '2022–2023 baseline surveys',
        source: props.dataset_source || 'GCC SWD + FABDEM + CFLOWS',
      };
    }

    const wqSamples = story.contamination?.samples || story.contamination?.results || [];
    const wqMatch = wqSamples.find((s) => s.location_id === locId) || wqSamples[0];
    return {
      name: wqMatch?.location_name || locName,
      measured: 'Dissolved salts (TDS)',
      value: wqMatch?.tds_mg_l != null ? Number(wqMatch.tds_mg_l).toFixed(0) : 'Station log',
      unit: wqMatch?.tds_mg_l != null ? 'mg/L TDS' : 'station',
      date:
        wqMatch?.sampled_at || wqMatch?.recorded_at
          ? formatDateTime(wqMatch.sampled_at || wqMatch.recorded_at).split(',')[0]
          : props.dataset_date || 'Archived sample',
      source: props.dataset_source || story.contamination?.data_source || 'TN SW GW / CPCB',
    };
  }, [activeTheme, selectedLocId, loadedFeatures, story]);

  return (
    <section
      id="explore-map"
      aria-labelledby="explore-map-heading"
      className="border-t border-white/10 bg-[#071725] py-24 text-white lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#62B6C9]">
              Story 06 · Bringing It Together
            </p>
            <h2
              id="explore-map-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-white sm:text-5xl"
            >
              One city. A clearer picture.
            </h2>
            <p className="mt-3 text-base text-[#A6AFB5]">
              Explore verified groundwater stations, reservoirs, stormwater boundaries and water-quality sites on one geographic canvas.
            </p>
          </div>

          <Link
            to="/map"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-sm bg-[#62B6C9] px-5 py-2.5 text-sm font-medium text-[#071725] transition-colors hover:bg-[#7bc5d6] lg:self-auto"
          >
            <span>Open Full Map</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </MotionReveal>

        {/* Clean Solid Theme & Overlay Controls */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chennai map themes">
            {MAP_THEMES.map((theme) => {
              const active = activeTheme === theme.key;
              return (
                <button
                  key={theme.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTheme(theme.key);
                    setSelectedLocId('');
                  }}
                  className={`rounded-sm border px-4 py-2 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'border-[#62B6C9] bg-[#31566B] text-white'
                      : 'border-white/15 bg-[#102A3A] text-[#A6AFB5] hover:text-white'
                  }`}
                >
                  {theme.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#A6AFB5]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showWaterways}
                onChange={(e) => setShowWaterways(e.target.checked)}
                className="accent-[#62B6C9]"
              />
              <span>Rivers &amp; Water Bodies</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showHotspots}
                onChange={(e) => setShowHotspots(e.target.checked)}
                className="accent-[#62B6C9]"
              />
              <span>Past Flood Spots</span>
            </label>
          </div>
        </div>

        {/* Large Geographic Map + Minimal Location Inspector */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ChennaiRiskMap
              activeModule={activeTheme}
              visibleModules={visibleModules}
              selectedLocation={selectedLocId ? { id: selectedLocId } : null}
              onSelectLocationId={(locId) => setSelectedLocId(locId)}
              scrollWheelZoom={false}
              allowDataModeSwitch
              heightPx={480}
              onLayersLoaded={handleLayersLoaded}
            />
          </div>

          <aside className="flex flex-col justify-between rounded-sm border border-white/12 bg-[#102A3A] p-6 lg:col-span-4">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/12 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#62B6C9]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  Location Information
                </span>
                <span className="text-[11px] text-[#A6AFB5]">EPSG:4326</span>
              </div>

              {selectableLocations.length > 0 && (
                <div>
                  <label
                    htmlFor="landing-map-location-select"
                    className="block text-xs text-[#A6AFB5]"
                  >
                    Select a mapped location
                  </label>
                  <select
                    id="landing-map-location-select"
                    value={selectedLocId}
                    onChange={(e) => setSelectedLocId(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-white/20 bg-[#071725] px-3 py-2 text-xs text-white focus:border-[#62B6C9] focus:outline-none"
                  >
                    <option value="">First verified location in layer</option>
                    {selectableLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <p className="inline-flex items-center gap-1.5 text-xs text-[#62B6C9]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Location</span>
                </p>
                <h3 className="mt-1 font-display text-2xl font-normal text-white">
                  {inspectedRecord.name}
                </h3>
              </div>

              <dl className="space-y-3 border-t border-white/12 pt-4 text-xs">
                <div>
                  <dt className="text-[#A6AFB5]">Measured parameter</dt>
                  <dd className="mt-0.5 text-sm font-medium text-white">
                    {inspectedRecord.measured}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-[#A6AFB5]">Recorded value</dt>
                    <dd className="mt-0.5 font-medium text-white tabular-nums">
                      {inspectedRecord.value}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A6AFB5]">Unit</dt>
                    <dd className="mt-0.5 font-medium text-white">{inspectedRecord.unit}</dd>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-[#A6AFB5]">Date</dt>
                    <dd className="mt-0.5 font-medium text-white">{inspectedRecord.date}</dd>
                  </div>
                  <div>
                    <dt className="text-[#A6AFB5]">Source</dt>
                    <dd className="mt-0.5 font-medium text-white">{inspectedRecord.source}</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-white/12 pt-4">
              <Link
                to="/map"
                className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[#62B6C9]/60 bg-[#071725] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#31566B]"
              >
                <span>Inspect Full Spatial Layers</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
