import { useState } from 'react';
import { Download, FileBarChart2 } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { reportsService } from '../services/reportsService';
import PageHeader from '../components/common/PageHeader';
import FilterBar from '../components/common/FilterBar';
import ChartCard from '../components/common/ChartCard';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { formatConfidence, formatDateTime, formatUnitValue } from '../utils/formatters';

export default function ReportsPage() {
  const [moduleFilter, setModuleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('2026-07-01');
  const [toDate, setToDate] = useState('2026-12-31');

  const { data, loading, error, refetch } = useAsyncData(
    () => reportsService.getSummary({ from: fromDate, to: toDate }),
    [fromDate, toDate]
  );

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const rows = (data.historical_vs_predicted || []).filter((item) => {
    if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.location_name.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportCsv = () => {
    const header = [
      'ID',
      'City',
      'Module',
      'Location',
      'Resolution',
      'Historical Baseline',
      'Predicted Value',
      'Unit',
      'Risk Score',
      'Risk Level',
      'Confidence Score',
      'Model Version',
      'Is Mock',
      'Created At',
    ];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.city,
          r.module,
          `"${r.location_name}"`,
          r.analysis_resolution,
          `"${r.historical_baseline}"`,
          r.predicted_value ?? '',
          r.unit,
          r.risk_score,
          r.risk_level,
          r.confidence_score ?? 'null',
          r.model_version,
          r.is_mock,
          r.created_at,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalnetra-chennai-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytical Reports & Provenance Export"
        subtitle="Historical baseline versus mock prediction comparison with explicit provenance metadata."
        badge="Chennai · CSV Supported"
        actions={
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter by location or module..."
      >
        <select
          aria-label="Filter report by module"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 text-xs text-slate-200"
        >
          <option value="all">All Modules</option>
          <option value="groundwater">Groundwater</option>
          <option value="scarcity">Water Scarcity</option>
          <option value="flooding">Flood Susceptibility</option>
          <option value="contamination">Water Quality</option>
        </select>

        <input
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-200"
        />
        <input
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-200"
        />
      </FilterBar>

      <ChartCard
        title="Historical Baseline vs. Model Prediction Summary"
        subtitle={`Source: ${data.provenance.source} (${data.provenance.licence})`}
        badge="is_mock: true"
      >
        {rows.length === 0 ? (
          <EmptyState
            title="No report rows match your filters"
            description="Adjust module or search filters to view records."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Module</th>
                  <th className="py-2 px-2">Location</th>
                  <th className="py-2 px-2">Resolution</th>
                  <th className="py-2 px-2">Historical Baseline</th>
                  <th className="py-2 px-2">Predicted Output</th>
                  <th className="py-2 px-2">Risk Band</th>
                  <th className="py-2 px-2">Confidence</th>
                  <th className="py-2 pl-2">Generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 tabular-nums">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 pr-3 font-mono uppercase text-cyan-300">
                      <span className="inline-flex items-center gap-1.5">
                        <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {r.module}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-200">{r.location_name}</td>
                    <td className="py-2.5 px-2 font-mono text-slate-300">{r.analysis_resolution}</td>
                    <td className="py-2.5 px-2 font-mono text-slate-300">{r.historical_baseline}</td>
                    <td className="py-2.5 px-2 font-mono text-slate-100">
                      {formatUnitValue(r.predicted_value, r.unit)}
                    </td>
                    <td className="py-2.5 px-2">
                      <RiskBadge level={r.risk_level} score={r.risk_score} showScore />
                    </td>
                    <td className="py-2.5 px-2 text-slate-300">
                      {formatConfidence(r.confidence_score)}
                    </td>
                    <td className="py-2.5 pl-2 text-slate-400">{formatDateTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  );
}

