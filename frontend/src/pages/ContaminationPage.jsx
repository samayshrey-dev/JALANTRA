import { FlaskConical } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { contaminationService } from '../services/contaminationService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import { formatDateTime } from '../utils/formatters';

export default function ContaminationPage() {
  const { selectedLocationId } = useFilters();
  const { data, loading, error, refetch } = useAsyncData(
    () => contaminationService.getMeasurements(selectedLocationId),
    [selectedLocationId]
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const activeSample =
    data.samples.find((s) => s.location_id === selectedLocationId) || data.samples[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Water Quality & Contamination Analytics"
        subtitle="Physicochemical and biological water-quality indicators with laboratory verification tracking."
        badge="res: station · Evidence-Backed"
        actions={<LocationSelector filterModule="contamination" />}
      />

      <DomainDisclaimer title="Evidence Integrity Guardrail" tone="warning">
        {data.evidence_notice}
      </DomainDisclaimer>

      {/* Latest Parameter Indicators */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          title="pH Level"
          value={activeSample.ph}
          unit="pH"
          subtitle="Reference: 6.5–8.5"
          icon={FlaskConical}
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Total Dissolved Solids"
          value={activeSample.tds_mg_l}
          unit="mg/L"
          subtitle="BIS acceptable: 500"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Turbidity"
          value={activeSample.turbidity_ntu}
          unit="NTU"
          subtitle="Reference limit: 1–5"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Dissolved Oxygen"
          value={activeSample.dissolved_oxygen_mg_l}
          unit="mg/L"
          subtitle="Higher supports aquatic health"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Nitrate (NO₃⁻)"
          value={activeSample.nitrate_mg_l}
          unit="mg/L"
          subtitle="BIS limit: 45 mg/L"
          riskLevel={activeSample.nitrate_mg_l > 45 ? 'high' : 'low'}
          isMock={activeSample.is_mock}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Historical TDS & Nitrate Trends (Mock)"
          subtitle="Concentration in mg/L"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trends}
            xKey="month"
            yUnit="mg/L"
            series={[
              { dataKey: 'tds_mg_l', name: 'TDS (mg/L)', color: '#22D3EE' },
              { dataKey: 'nitrate_mg_l', name: 'Nitrate (mg/L)', color: '#F59E0B' },
            ]}
          />
        </ChartCard>

        <ChartCard
          title="pH, Turbidity & Dissolved Oxygen Trends (Mock)"
          subtitle="pH units, NTU, and DO (mg/L)"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trends}
            xKey="month"
            series={[
              { dataKey: 'ph', name: 'pH', color: '#38BDF8' },
              { dataKey: 'turbidity_ntu', name: 'Turbidity (NTU)', color: '#FB923C' },
              { dataKey: 'dissolved_oxygen_mg_l', name: 'DO (mg/L)', color: '#34D399' },
            ]}
          />
        </ChartCard>
      </section>

      <ChartCard
        title="Station Sample Log (Mock)"
        subtitle="Shows lab_verified status alongside measured indicators — never auto-labels water safe/unsafe"
        badge="samples"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 px-2">Sampled At</th>
                <th className="py-2 px-2">pH</th>
                <th className="py-2 px-2">TDS (mg/L)</th>
                <th className="py-2 px-2">Turbidity (NTU)</th>
                <th className="py-2 px-2">DO (mg/L)</th>
                <th className="py-2 px-2">Nitrate (mg/L)</th>
                <th className="py-2 px-2">Evidence</th>
                <th className="py-2 pl-2">Indicator Band</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 tabular-nums">
              {data.samples.map((s) => (
                <tr key={s.id} className="hover:bg-slate-900/40">
                  <td className="py-2.5 pr-3 font-medium text-slate-200">{s.location_name}</td>
                  <td className="py-2.5 px-2 text-slate-400">{formatDateTime(s.sampled_at)}</td>
                  <td className="py-2.5 px-2 font-mono">{s.ph}</td>
                  <td className="py-2.5 px-2 font-mono">{s.tds_mg_l}</td>
                  <td className="py-2.5 px-2 font-mono">{s.turbidity_ntu}</td>
                  <td className="py-2.5 px-2 font-mono">{s.dissolved_oxygen_mg_l}</td>
                  <td className="py-2.5 px-2 font-mono">{s.nitrate_mg_l}</td>
                  <td className="py-2.5 px-2">
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                      {s.lab_verified ? 'Lab Verified' : 'Unverified Mock'}
                    </span>
                  </td>
                  <td className="py-2.5 pl-2">
                    <RiskBadge level={s.risk_level} score={s.risk_score} showScore />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

