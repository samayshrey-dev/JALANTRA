import { useState } from 'react';
import { Bell, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAlerts } from '../context/AlertContext';
import { useToast } from '../context/ToastContext';
import PageHeader from '../components/common/PageHeader';
import KpiCard from '../components/common/KpiCard';
import FilterBar from '../components/common/FilterBar';
import AlertCard from '../components/common/AlertCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Tabs from '../components/ui/Tabs';
import Select from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/Modal';

export default function AlertsPage() {
  const { alerts, loading, error, refreshAlerts, acknowledgeAlert, resolveAlert } = useAlerts();
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [confirmResolveId, setConfirmResolveId] = useState(null);

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refreshAlerts} />;

  const activeCount = alerts.filter((a) => a.status === 'active').length;
  const ackCount = alerts.filter((a) => a.status === 'acknowledged').length;
  const resolvedCount = alerts.filter((a) => a.status === 'resolved').length;

  const filtered = alerts.filter((alert) => {
    if (statusFilter !== 'all' && alert.status !== statusFilter) return false;
    if (moduleFilter !== 'all' && alert.module !== moduleFilter) return false;
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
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

  const handleAck = async (id) => {
    await acknowledgeAlert(id);
    pushToast({
      title: 'Alert acknowledged',
      description: 'Status updated in session queue.',
      tone: 'success',
    });
  };

  const handleConfirmResolve = async () => {
    if (!confirmResolveId) return;
    await resolveAlert(confirmResolveId);
    pushToast({
      title: 'Alert resolved',
      description: 'Alert moved to resolved archive.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alert & Screening Queue"
        subtitle="Monitor active threshold and model alerts across Chennai reference zones and stations."
        badge="is_mock: true"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Operations' }, { label: 'Alerts' }]}
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard title="Active Alerts" value={activeCount} icon={Bell} riskLevel="high" />
        <KpiCard title="Acknowledged" value={ackCount} icon={ShieldAlert} riskLevel="moderate" />
        <KpiCard title="Resolved" value={resolvedCount} icon={CheckCircle2} riskLevel="low" />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeTab={statusFilter}
          onChange={setStatusFilter}
          tabs={[
            { key: 'all', label: 'All', count: alerts.length },
            { key: 'active', label: 'Active', count: activeCount },
            { key: 'acknowledged', label: 'Acknowledged', count: ackCount },
            { key: 'resolved', label: 'Resolved', count: resolvedCount },
          ]}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search alerts by location or message..."
      >
        <Select
          ariaLabel="Filter by risk module"
          value={moduleFilter}
          onChange={setModuleFilter}
          options={[
            { value: 'all', label: 'All Modules' },
            { value: 'groundwater', label: 'Groundwater' },
            { value: 'scarcity', label: 'Water Scarcity' },
            { value: 'flooding', label: 'Flood Intelligence' },
            { value: 'contamination', label: 'Water Quality' },
          ]}
        />
        <Select
          ariaLabel="Filter by severity"
          value={severityFilter}
          onChange={setSeverityFilter}
          options={[
            { value: 'all', label: 'All Severities' },
            { value: 'critical', label: 'Critical' },
            { value: 'high', label: 'High' },
            { value: 'warning', label: 'Warning' },
          ]}
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching alerts"
          description="Try clearing the search term or changing the status, module, or severity filters."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onAcknowledge={handleAck}
              onResolve={(id) => setConfirmResolveId(id)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmResolveId)}
        onClose={() => setConfirmResolveId(null)}
        onConfirm={handleConfirmResolve}
        title="Resolve Alert"
        message="Mark this screening alert as resolved? Once resolved, it remains visible under the Resolved tab for auditability."
        confirmLabel="Mark Resolved"
        confirmVariant="primary"
      />
    </div>
  );
}
