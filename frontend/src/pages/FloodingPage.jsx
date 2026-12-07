import { CloudRain, Layers } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { floodService } from '../services/floodService';
import PageHeader from '../components/common/PageHeader';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import RiskBadge from '../components/common/RiskBadge';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';

export default function FloodingPage() {
  const { data, loading, error, refetch } = useAsyncData(
    () => floodService.getFactors(),
    []
  );

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Urban Flood Susceptibility Analytics"
        subtitle="Terrain, drainage capacity, impervious surface, and rainfall vulnerability indicators."
        badge="Susceptibility Mapping · res: zone"
      />

      <DomainDisclaimer title="Methodological Scope — Not Real-Time Forecasting" tone="warning">
        {data.disclaimer}
      </DomainDisclaimer>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Susceptibility Distribution by Provisional Band (Mock)"
          subtitle="Number of reference zones per provisional risk band"
          badge="0.00–1.00"
        >
          <TrendChart
            type="bar"
            data={data.distribution}
            xKey="band"
            series={[{ dataKey: 'zones', name: 'Reference Zones', color: '#38BDF8' }]}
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
              { dataKey: 'rainfall_mm', name: 'Rainfall (mm)', color: '#22D3EE' },
              { dataKey: 'impervious_surface_pct', name: 'Impervious (%)', color: '#F59E0B' },
            ]}
          />
        </ChartCard>
      </section>

      <ChartCard
        title="Terrain & Drainage Indicators by Zone (Mock)"
        subtitle="Elevation (m MSL), slope (deg), and normalized drainage capacity (0–1)"
        badge="is_mock: true"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 px-3">Elevation (m)</th>
                <th className="py-2 px-3">Slope (°)</th>
                <th className="py-2 px-3">Drainage Index</th>
                <th className="py-2 px-3">Rainfall (mm)</th>
                <th className="py-2 pl-3">Susceptibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 tabular-nums">
              {data.factors.map((row) => (
                <tr key={row.location_id} className="hover:bg-slate-900/40">
                  <td className="py-2.5 pr-3 font-medium text-slate-200">
                    {row.location_name}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{row.elevation_m}</td>
                  <td className="py-2.5 px-3 font-mono">{row.slope_deg}</td>
                  <td className="py-2.5 px-3 font-mono">{row.drainage_capacity_index}</td>
                  <td className="py-2.5 px-3 font-mono">{row.rainfall_mm}</td>
                  <td className="py-2.5 pl-3">
                    <RiskBadge level={row.risk_level} score={row.susceptibility_score} showScore />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <section className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Layers className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>Geographical Susceptibility Context (Base Map Placeholder)</span>
          <CloudRain className="h-4 w-4 text-slate-500" aria-hidden="true" />
        </div>
        <ChennaiRiskMap activeModule="flooding" heightClass="h-[320px]" />
      </section>
    </div>
  );
}

