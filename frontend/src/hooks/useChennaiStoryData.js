import { useEffect, useState } from 'react';
import { dashboardService } from '../services/dashboardService';
import { groundwaterService } from '../services/groundwaterService';
import { scarcityService } from '../services/scarcityService';
import { floodService } from '../services/floodService';
import { contaminationService } from '../services/contaminationService';
import { alertsService } from '../services/alertsService';
import { reportsService } from '../services/reportsService';
import { mapService } from '../services/mapService';

const STORY_LAYER_SPECS = [
  { module: 'groundwater' },
  { module: 'gwr_blocks' },
  { module: 'scarcity' },
  { module: 'flooding' },
  { module: 'rivers' },
  { module: 'hotspots' },
  { module: 'contamination' },
];

/**
 * Loads live verified Chennai datasets across all 4 water domains and pre-warms
 * the GeoJSON layer cache once on LandingPage mount so scrolling never refetches APIs.
 */
export function useChennaiStoryData({ preloadGis = false } = {}) {
  const [state, setState] = useState({
    loading: true,
    dashboard: null,
    groundwater: null,
    reservoirs: null,
    flooding: null,
    contamination: null,
    alerts: null,
    provenance: null,
  });

  useEffect(() => {
    let active = true;

    async function loadStory() {
      const [
        dashboard,
        groundwater,
        reservoirs,
        flooding,
        contamination,
        alerts,
        provenance,
      ] = await Promise.all([
        dashboardService.getSummary().catch(() => null),
        groundwaterService.getMeasurements({ range: '5y' }).catch(() => null),
        scarcityService.getReservoirs().catch(() => null),
        floodService.getFactors({ resolution: 'zone' }).catch(() => null),
        contaminationService.getMeasurements({ page: 1, pageSize: 20 }).catch(() => null),
        alertsService.list({ page: 1, page_size: 12 }).catch(() => null),
        reportsService.getProvenance().catch(() => null),
      ]);

      // Optionally warm GIS layer cache only when requested by console/map views
      if (preloadGis) {
        mapService.preloadLayers(STORY_LAYER_SPECS).catch(() => {});
      }

      if (!active) return;
      setState({
        loading: false,
        dashboard,
        groundwater,
        reservoirs,
        flooding,
        contamination,
        alerts,
        provenance,
      });
    }

    loadStory();
    return () => {
      active = false;
    };
  }, []);

  return state;
}
