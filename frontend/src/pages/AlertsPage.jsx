import { useState } from 'react';
import { Bell, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAlerts } from '../context/AlertContext';
import PageHeader from '../components/common/PageHeader';
import KpiCard from '../components/common/KpiCard';
import FilterBar from '../components/common/FilterBar';
import AlertCard from '../components/common/AlertCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';

export default function AlertsPage() {
  const { alerts, loading, error, refreshAlerts, acknowledgeAlert, resolveAlert } = useAlerts();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refreshAlerts} />;

  const filtered = alerts.filter((alert) => {
    if (statusFilter !== 'all' && alert.status !== statusFilter) return false;
    if (moduleFilter !== 'all' && alert.module !== moduleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        alert.title.toLowerCase().includes(q) ||
        alert.location_name.toLowerCase().includes(q) ||
        alert.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = alerts.filter((a) => a.status === 'active').length;
  const ackCount = alerts.filter((a) => a.status === 'acknowledged').length;
  const resolvedCount = alerts.filter((a) => a.status === 'resolved').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Alert & Screening Queue"
        subtitle="Monitor active threshold and model alerts across Chennai reference zones and stations."
        badge="is_mock: true"
      />

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard title="Active Alerts" value={activeCount} icon={Bell} riskLevel="high" />
        <KpiCard title="Acknowledged" value={ackCount} icon={ShieldAlert} riskLevel="moderate" />
        <KpiCard title="Resolved" value={resolvedCount} icon={CheckCircle2} riskLevel="low" />
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search alerts by location or message..."
      >
        <select
          aria-label="Filter by alert status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 text-xs text-slate-200"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </select>

        <select
          aria-label="Filter by risk module"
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
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching alerts"
          description="Try clearing the search term or changing the status/module filters."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onAcknowledge={acknowledgeAlert}
              onResolve={resolveAlert}
            />
          ))}
        </div>
      )}
    </div>
  );
}

