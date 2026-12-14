import { GitCompare, Layers, MapPin, ShieldAlert } from 'lucide-react';
import Button from '../ui/Button';

function StationLinkList({ gwStations = [], wqStations = [], onSelectLocationId }) {
  return (
    <ul className="space-y-1.5 text-[11px]">
      {gwStations.slice(0, 3).map((st) => (
        <li key={`gw-${st.location_id}`}>
          <button
            type="button"
            onClick={() => onSelectLocationId?.(st.location_id)}
            className="flex w-full items-center justify-between rounded-sm border border-white/10 bg-[#071725] px-2.5 py-1.5 text-left hover:border-[#62B6C9]/50"
          >
            <span className="flex items-center gap-1.5 truncate text-[#F4F1EA]">
              <MapPin className="h-3 w-3 shrink-0 text-[#62B6C9]" aria-hidden="true" />
              <span className="truncate">{st.location_name}</span>
            </span>
            <span className="ml-2 shrink-0 font-mono text-[#62B6C9]">
              {st.latest_depth_m !== null && st.latest_depth_m !== undefined
                ? `${st.latest_depth_m}m`
                : '—'}
              {st.distance_km !== null && st.distance_km !== undefined
                ? ` · ${st.distance_km}km`
                : ''}
            </span>
          </button>
        </li>
      ))}
      {wqStations.slice(0, 2).map((st) => (
        <li key={`wq-${st.location_id}`}>
          <button
            type="button"
            onClick={() => onSelectLocationId?.(st.location_id)}
            className="flex w-full items-center justify-between rounded-sm border border-white/10 bg-[#071725] px-2.5 py-1.5 text-left hover:border-[#62B6C9]/50"
          >
            <span className="flex items-center gap-1.5 truncate text-[#F4F1EA]">
              <MapPin className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
              <span className="truncate">{st.location_name}</span>
            </span>
            <span className="ml-2 shrink-0 font-mono text-[#A6AFB5]">
              {st.sample_count} samples
              {st.distance_km !== null && st.distance_km !== undefined
                ? ` · ${st.distance_km}km`
                : ''}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function WardProfileDrawer({
  profile,
  loading = false,
  onSelectLocationId,
  onCompare,
}) {
  if (loading) {
    return (
      <div className="ocean-panel animate-pulse space-y-2 rounded-sm p-4">
        <div className="h-3 w-2/3 rounded bg-white/10" />
        <div className="h-16 rounded bg-white/5" />
      </div>
    );
  }

  if (!profile || !profile.location) {
    return null;
  }

  const terrain = profile.terrain_and_infrastructure;
  const gwStation = profile.groundwater_station;
  const wqStation = profile.water_quality_station;

  const insideGw = profile.monitoring_stations?.inside_ward?.groundwater || [];
  const insideWq = profile.monitoring_stations?.inside_ward?.water_quality || [];
  const nearbyGw =
    profile.monitoring_stations?.nearby_within_5km?.groundwater ||
    profile.nearby_monitoring_stations?.groundwater ||
    [];
  const nearbyWq =
    profile.monitoring_stations?.nearby_within_5km?.water_quality ||
    profile.nearby_monitoring_stations?.water_quality ||
    [];

  const hasInside = insideGw.length > 0 || insideWq.length > 0;
  const hasNearby = nearbyGw.length > 0 || nearbyWq.length > 0;

  return (
    <div className="ocean-panel space-y-3 rounded-sm p-4" data-testid="ward-profile-drawer">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#62B6C9]">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Terrain &amp; Infrastructure Profile
        </span>
        <span className="font-mono text-[10px] text-[#A6AFB5]">
          {profile.location.location_type}
        </span>
      </div>

      {terrain ? (
        <dl className="grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <dt className="text-[#A6AFB5]">Elevation Tier</dt>
            <dd className="font-medium text-white">{terrain.elevation_tier}</dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">SWD Density</dt>
            <dd className="font-mono text-white">
              {terrain.drainage_density_km_per_sq_km !== null &&
              terrain.drainage_density_km_per_sq_km !== undefined
                ? `${terrain.drainage_density_km_per_sq_km} km/km²`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">SWD Length / Segs</dt>
            <dd className="font-mono text-white">
              {terrain.drain_length_km !== null && terrain.drain_length_km !== undefined
                ? `${terrain.drain_length_km} km`
                : '—'}
              {terrain.drain_segments_count !== null && terrain.drain_segments_count !== undefined
                ? ` (${terrain.drain_segments_count})`
                : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">CFLOWS Overlap</dt>
            <dd className="font-mono text-white">
              {terrain.cflows_hazard_overlap_pct !== null &&
              terrain.cflows_hazard_overlap_pct !== undefined
                ? `${terrain.cflows_hazard_overlap_pct}%`
                : '—'}
              {terrain.cflows_high_hazard_sq_km !== null &&
              terrain.cflows_high_hazard_sq_km !== undefined
                ? ` (${terrain.cflows_high_hazard_sq_km} km²)`
                : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">2015/2020 Hotspots</dt>
            <dd className="font-mono text-amber-200">
              {terrain.historical_hotspot_count !== null &&
              terrain.historical_hotspot_count !== undefined
                ? terrain.historical_hotspot_count
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">Area</dt>
            <dd className="font-mono text-white">
              {terrain.area_sq_km !== null && terrain.area_sq_km !== undefined
                ? `${terrain.area_sq_km} km²`
                : '—'}
            </dd>
          </div>
        </dl>
      ) : gwStation ? (
        <dl className="grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <dt className="text-[#A6AFB5]">Latest Depth</dt>
            <dd className="font-mono text-white">{gwStation.latest_depth_m} m bgl</dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">Median / Net Change</dt>
            <dd className="font-mono text-white">
              {gwStation.median_depth_m} m ({gwStation.net_observed_change_m > 0 ? '+' : ''}
              {gwStation.net_observed_change_m} m)
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#A6AFB5]">Station Classification</dt>
            <dd className="text-[#62B6C9]">
              {gwStation.is_aliased_group
                ? `Verified alias: ${gwStation.canonical_station_name}`
                : `Distinct station (${gwStation.location_name})`}
            </dd>
          </div>
        </dl>
      ) : wqStation ? (
        <dl className="grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <dt className="text-[#A6AFB5]">Water-Quality Samples</dt>
            <dd className="font-mono text-white">{wqStation.sample_count}</dd>
          </div>
          <div>
            <dt className="text-[#A6AFB5]">Median TDS / pH</dt>
            <dd className="font-mono text-white">
              {wqStation.parameters?.tds_mg_l?.median ?? '—'} mg/L ·{' '}
              {wqStation.parameters?.ph?.median ?? '—'} pH
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs text-[#A6AFB5]">
          No ward/zone SWD terrain profile recorded for this location.
        </p>
      )}

      {hasInside && (
        <div className="space-y-1.5 border-t border-white/10 pt-2.5" data-testid="stations-inside-ward">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#F4F1EA]">Stations Inside Boundary</p>
            <span className="font-mono text-[10px] text-[#62B6C9]">res: station</span>
          </div>
          <StationLinkList
            gwStations={insideGw}
            wqStations={insideWq}
            onSelectLocationId={onSelectLocationId}
          />
          <p className="text-[10px] text-[#A6AFB5]">
            Point observations inside boundary; not ward-wide averages.
          </p>
        </div>
      )}

      {hasNearby && (
        <div className="space-y-1.5 border-t border-white/10 pt-2.5" data-testid="stations-nearby-outside">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-amber-200">
              Nearby Outside Boundary (≤ 5 km)
            </p>
            <span className="font-mono text-[10px] text-amber-200/80">outside ward</span>
          </div>
          <StationLinkList
            gwStations={nearbyGw}
            wqStations={nearbyWq}
            onSelectLocationId={onSelectLocationId}
          />
          <p className="text-[10px] text-[#A6AFB5]">
            Located outside this ward perimeter; never averaged or presented as ward-level conditions.
          </p>
        </div>
      )}

      {profile.scarcity_resolution_notice?.note && (
        <div className="flex items-start gap-2 rounded-sm border border-white/10 bg-[#071725] p-2 text-[10px] text-[#A6AFB5]">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#62B6C9]" aria-hidden="true" />
          <span>{profile.scarcity_resolution_notice.note}</span>
        </div>
      )}

      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={() => onCompare?.(profile.location.id)}
      >
        <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
        Compare Two Locations
      </Button>
    </div>
  );
}
