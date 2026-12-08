import { useState } from 'react';
import { Layers, Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { floodService } from '../services/floodService';
import PageHeader from '../components/common/PageHeader';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import RiskBadge from '../components/common/RiskBadge';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import PredictionCard from '../components/common/PredictionCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DataTable from '../components/ui/DataTable';
import Accordion from '../components/ui/Accordion';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import RevealOnScroll from '../components/effects/RevealOnScroll';

export default function FloodingPage() {
  const { selectedLocationId, selectedLocation } = useFilters();
  const { pushToast } = useToast();
  const [rainfallMm, setRainfallMm] = useState('165');
  const [drainageIdx, setDrainageIdx] = useState('0.45');
  const [imperviousPct, setImperviousPct] = useState('74');

  const { data, loading, error, refetch } = useAsyncData(
    () => floodService.getFactors(),
    []
  );

  const prediction = usePrediction('flooding', floodService.assessSusceptibility);

  const handleAssess = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId,
      overrides: {
        rainfall_mm: Number(rainfallMm),
        drainage_capacity_index: Number(drainageIdx),
        impervious_surface_pct: Number(imperviousPct),
      },
    });
    if (res) {
      pushToast({
        title: 'Flood susceptibility evaluated (Mock)',
        description: `Provisional score: ${res.risk_score} (${res.risk_level})`,
      });
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const columns = [
    { key: 'location_name', label: 'Location', sortable: true },
    {
      key: 'elevation_m',
      label: 'Elevation (m)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.elevation_m}</span>,
    },
    {
      key: 'slope_deg',
      label: 'Slope (°)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.slope_deg}</span>,
    },
    {
      key: 'drainage_capacity_index',
      label: 'Drainage Index',
      sortable: true,
      render: (r) => <span className="font-mono">{r.drainage_capacity_index}</span>,
    },
    {
      key: 'rainfall_mm',
      label: 'Rainfall (mm)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.rainfall_mm}</span>,
    },
    {
      key: 'susceptibility_score',
      label: 'Susceptibility',
      sortable: true,
      render: (r) => (
        <RiskBadge level={r.risk_level} score={r.susceptibility_score} showScore />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Urban Flood Susceptibility Analytics"
        subtitle="Terrain, drainage capacity, impervious surface, and rainfall vulnerability indicators."
        badge="Susceptibility Mapping · res: zone"
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'Intelligence' },
          { label: 'Flood Intelligence' },
        ]}
      />

      <DomainDisclaimer title="Methodological Scope — Not Real-Time Forecasting" tone="warning">
        {data.disclaimer}
      </DomainDisclaimer>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Susceptibility Distribution by Provisional Band (Mock)"
          subtitle="Number of reference zones per provisional risk band"
          badge="0.00–1.00"
        >
          <TrendChart
            type="bar"
            data={data.distribution}
            xKey="band"
            series={[{ dataKey: 'zones', name: 'Reference Zones', color: '#1677FF' }]}
          />
        </ChartCard>

        <ChartCard
          title="Rainfall vs. Impervious Surface Factors (Mock)"
          subtitle="Scenario rainfall (mm) and impervious cover (%)"
          badge="is_mock: true"
        >
          <TrendChart
            type="bar"
            data={data.factors}
            xKey="location_name"
            series={[
              { dataKey: 'rainfall_mm', name: 'Rainfall (mm)', color: '#0EA5E9' },
              { dataKey: 'impervious_surface_pct', name: 'Impervious (%)', color: '#D97706' },
            ]}
          />
        </ChartCard>
      </section>

      <ChartCard
        title="Terrain & Drainage Indicators by Zone (Mock)"
        subtitle="Elevation (m MSL), slope (deg), and normalized drainage capacity (0–1)"
        badge="is_mock: true"
      >
        <DataTable columns={columns} rows={data.factors} rowKey="location_id" />
      </ChartCard>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <form
          onSubmit={handleAssess}
          className="ocean-panel space-y-4 rounded p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Scenario Susceptibility Evaluator
            </h2>
            <p className="mt-0.5 text-xs text-[#A8BCD6]">
              Test terrain sensitivity under rainfall scenarios (not a live forecast). Higher
              drainage index means water clears faster; higher impervious % means more concrete runoff.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Rainfall"
              unit="mm"
              type="number"
              min="0"
              value={rainfallMm}
              onChange={(e) => setRainfallMm(e.target.value)}
              error={prediction.validationErrors.rainfall_mm}
            />
            <Input
              label="Drainage"
              unit="0–1"
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={drainageIdx}
              onChange={(e) => setDrainageIdx(e.target.value)}
              error={prediction.validationErrors.drainage_capacity_index}
            />
            <Input
              label="Impervious"
              unit="%"
              type="number"
              min="0"
              max="100"
              value={imperviousPct}
              onChange={(e) => setImperviousPct(e.target.value)}
              error={prediction.validationErrors.impervious_surface_pct}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={prediction.submitting || !selectedLocationId}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Evaluating...' : 'Evaluate Susceptibility'}
          </Button>
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Susceptibility Output — ${selectedLocation?.name || 'Zone'}`}
            />
          ) : (
            <Accordion
              items={[
                {
                  title: 'Why Susceptibility Mapping Is Not Real-Time Flood Forecasting',
                  content:
                    'Flood susceptibility ranks relative vulnerability from elevation, slope, drainage capacity, impervious surface percentage, and scenario rainfall. Real-time flood forecasting requires live gauge telemetry, hydrodynamic routing, and calibrated warning thresholds.',
                },
                {
                  title: 'Chennai GIS Integration Status (Phase 4)',
                  content:
                    'Ward-level stormwater drainage and DEM overlays will be ingested into PostGIS in EPSG:4326 only after source verification and provenance registration.',
                },
              ]}
            />
          )}
        </div>
      </section>

      <RevealOnScroll>
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-[#F4F8FF]">
            <Layers className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
            <span>Geographical Susceptibility Context (Live Base Map)</span>
          </div>
          <ChennaiRiskMap activeModule="flooding" heightPx={340} />
        </section>
      </RevealOnScroll>
    </div>
  );
}
