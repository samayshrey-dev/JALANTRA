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
        measured: 'Underground water level (depth)',
        value:
          gwMatch?.latest_depth_m != null
            ? Number(gwMatch.latest_depth_m).toFixed(2)
            : 'See module telemetry',
        unit: gwMatch?.latest_depth_m != null ? 'metres below ground (m bgl)' : 'station',
        date:
          gwMatch?.latest_recorded_at || gwMatch?.latest_date
            ? formatDateTime(gwMatch.latest_recorded_at || gwMatch.latest_date).split(',')[0]
            : props.dataset_date || 'Archived record',
        source: props.dataset_source || story.groundwater?.data_source || 'CGWB',
      };
    }

    if (activeTheme === 'scarcity') {
      const sum = story.reservoirs?.summary || {};
      return {
        name: props.name || 'Chennai Six-Reservoir Supply Network',
        measured: 'Combined metropolitan reservoir storage',
        value: sum.storage_pct != null ? `${Number(sum.storage_pct).toFixed(1)}% full` : 'Citywide supply',
        unit: sum.total_storage_mcft != null ? `${Number(sum.total_storage_mcft).toLocaleString()} mcft stored` : 'citywide',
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
            ? `${Number(flMatch.elevation_m).toFixed(1)} m (${flMatch.cflows_hazard_overlap_pct ?? '—'}% CFLOWS)`
            : 'Terrain & drainage geometry',
        unit: 'elevation (m) · static susceptibility',
        date: props.dataset_date || '2022–2023 baseline surveys',
        source: props.dataset_source || 'GCC SWD + FABDEM + CFLOWS',
      };
    }

    const wqSamples = story.contamination?.samples || story.contamination?.results || [];
    const wqMatch = wqSamples.find((s) => s.location_id === locId) || wqSamples[0];
    return {
      name: wqMatch?.location_name || locName,
      measured: 'Dissolved salts (TDS) & nitrate screening',
      value: wqMatch?.tds_mg_l != null ? Number(wqMatch.tds_mg_l).toFixed(0) : 'Station measurement',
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
      className="border-t border-white/[0.07] bg-[#050C1A] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
              Interactive Map
            </p>
            <h2
              id="explore-map-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
            >
              Explore Chennai.
            </h2>
            <p className="mt-3 max-w-xl text-base text-[#A5B5C8]">
              See the city&apos;s water information come together in one place. Select a theme or click any location to inspect real records.
            </p>
          </div>

          <Link
            to="/map"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-sm bg-[#168BCE] px-5 py-2.5 text-sm font-medium text-[#F4F8FC] transition-colors hover:bg-[#1a9be3] lg:self-auto"
          >
            <span>Open Full Map</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </MotionReveal>

        {/* Theme & Context Layer Switchers */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.09] pb-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Map water themes">
            {MAP_THEMES.map((theme) => {
              const active = activeTheme === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => {
                    setActiveTheme(theme.key);
                    setSelectedLocId('');
                  }}
                  className={`rounded-sm border px-4 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#42C7E8] bg-[#168BCE]/25 text-[#F4F8FC]'
                      : 'border-white/15 bg-[#071224] text-[#A5B5C8] hover:text-[#F4F8FC]'
                  }`}
                >
                  {theme.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[#A5B5C8]">
              <Layers className="h-3.5 w-3.5 text-[#42C7E8]" aria-hidden="true" />
              <span>Map overlays:</span>
            </span>
            <button
              type="button"
              onClick={() => setShowWaterways((v) => !v)}
              className={`rounded-sm border px-3 py-1 transition-colors ${
                showWaterways
                  ? 'border-[#42C7E8]/60 bg-[#0B172C] text-[#42C7E8]'
                  : 'border-white/10 text-[#A5B5C8] hover:text-[#F4F8FC]'
              }`}
            >
              + Waterways
            </button>
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`rounded-sm border px-3 py-1 transition-colors ${
                showHotspots
                  ? 'border-[#42C7E8]/60 bg-[#0B172C] text-[#42C7E8]'
                  : 'border-white/10 text-[#A5B5C8] hover:text-[#F4F8FC]'
              }`}
            >
              + 2015/20 Flood Spots
            </button>
          </div>
        </div>

        {/* Map Canvas + Location Information Panel */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ChennaiRiskMap
              activeModule={activeTheme}
              visibleModules={visibleModules}
              selectedLocation={selectedLocId ? { id: selectedLocId } : undefined}
              onSelectLocationId={setSelectedLocId}
              autoFocusSelected
              scrollWheelZoom={false}
              heightPx={480}
              onLayersLoaded={handleLayersLoaded}
            />
          </div>

          <aside
            aria-label="Selected Chennai location information"
            className="flex flex-col justify-between rounded-sm border border-white/[0.1] bg-[#0B172C] p-6 lg:col-span-4"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#42C7E8]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Location Information</span>
                </div>
                <span className="text-[11px] text-[#A5B5C8]">EPSG:4326</span>
              </div>

              {selectableLocations.length > 1 && (
                <div>
                  <label htmlFor="explore-location-picker" className="block text-xs text-[#A5B5C8]">
                    Jump to a monitoring location ({selectableLocations.length})
                  </label>
                  <select
                    id="explore-location-picker"
                    value={selectedLocId}
                    onChange={(e) => setSelectedLocId(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-white/15 bg-[#071224] px-3 py-2 text-xs text-[#F4F8FC] focus:border-[#42C7E8] focus:outline-none"
                  >
                    <option value="">Featured Chennai Location</option>
                    {selectableLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <h3 className="font-display text-xl font-normal text-[#F4F8FC]">
                  {inspectedRecord.name}
                </h3>
                <p className="mt-1 text-xs text-[#A5B5C8]">{inspectedRecord.measured}</p>
              </div>

              <dl className="space-y-3 border-t border-white/[0.09] pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-xs text-[#A5B5C8]">Recorded value</dt>
                  <dd className="font-medium text-[#42C7E8] tabular-nums">
                    {inspectedRecord.value}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-xs text-[#A5B5C8]">Unit / scale</dt>
                  <dd className="text-right text-xs text-[#F4F8FC]">{inspectedRecord.unit}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-xs text-[#A5B5C8]">Date</dt>
                  <dd className="text-right text-xs text-[#F4F8FC]">{inspectedRecord.date}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-xs text-[#A5B5C8]">Data source</dt>
                  <dd className="text-right text-xs text-[#F4F8FC]">{inspectedRecord.source}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-white/[0.09] pt-4">
              <Link
                to="/map"
                className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[#42C7E8]/55 bg-[#071224] px-4 py-2.5 text-xs font-medium text-[#F4F8FC] transition-colors hover:border-[#42C7E8] hover:bg-[#168BCE]/20"
              >
                <span>Explore Full Spatial Workspace</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#42C7E8]" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
