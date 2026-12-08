import { useCallback, useEffect, useState } from 'react';
import { BellRing, ChevronLeft, ChevronRight, Lock, RefreshCw, RotateCcw } from 'lucide-react';
import { useAlerts } from '../context/AlertContext';
import { useAuth } from '../context/AuthContext';
import { useFilters } from '../context/FilterContext';
import { useToast } from '../context/ToastContext';
import { alertsService } from '../services/alertsService';
import PageHeader from '../components/common/PageHeader';
import AlertCard from '../components/common/AlertCard';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import RiskBadge from '../components/common/RiskBadge';
import Tabs from '../components/ui/Tabs';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { formatDateTime } from '../utils/formatters';

const PAGE_SIZE = 12;

export default function AlertsPage() {
  const { acknowledgeAlert, resolveAlert, refreshAlerts } = useAlerts();
  const { canWriteOperational, isAdmin } = useAuth();
  const { locations } = useFilters();
  const { pushToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState({
    total: 0,
    active: 0,
    acknowledged: 0,
    resolved: 0,
  });
  const [pageIsMock, setPageIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveNote, setResolveNote] = useState('');
  const [submittingTransition, setSubmittingTransition] = useState(false);

  const [detailAlert, setDetailAlert] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailNote, setDetailNote] = useState('');

  const loadAlertsPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (severityFilter !== 'all') params.severity = severityFilter;
      if (moduleFilter !== 'all') params.module = moduleFilter;
      if (locationFilter) params.location_id = locationFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const data = await alertsService.list(params);
      const results = data?.results || [];
      setItems(results);
      setTotalCount(data?.count ?? results.length);
      if (data?.status_counts) {
        setStatusCounts(data.status_counts);
      } else {
        setStatusCounts({
          total: results.length,
          active: results.filter((a) => a.status === 'active').length,
          acknowledged: results.filter((a) => a.status === 'acknowledged').length,
          resolved: results.filter((a) => a.status === 'resolved').length,
        });
      }
      setPageIsMock(Boolean(data?.is_mock));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load alerts.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, severityFilter, moduleFilter, locationFilter, fromDate, toDate]);

  useEffect(() => {
    loadAlertsPage();
  }, [loadAlertsPage]);

  const handleAcknowledge = async (id, note = '') => {
    setSubmittingTransition(true);
    try {
      const updated = await acknowledgeAlert(id, note);
      setItems((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...updated, status: updated?.status || 'acknowledged' } : a
        )
      );
      setStatusCounts((prev) => ({
        ...prev,
        active: Math.max(0, prev.active - 1),
        acknowledged: prev.acknowledged + 1,
      }));
      if (detailAlert?.id === id) {
        setDetailAlert((prev) => (prev ? { ...prev, ...updated, status: 'acknowledged' } : prev));
        setDetailNote('');
      }
      pushToast({
        title: 'Alert acknowledged',
        description: 'Recorded in immutable alert audit log.',
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Action blocked',
        description: err?.response?.data?.message || 'Could not acknowledge alert.',
        variant: 'error',
      });
    } finally {
      setSubmittingTransition(false);
    }
  };

  const handleOpenResolveModal = (id) => {
    setResolveTarget(id);
    setResolveNote('');
  };

  const handleConfirmResolve = async () => {
    if (!resolveTarget) return;
    setSubmittingTransition(true);
    try {
      const targetItem = items.find((a) => a.id === resolveTarget) || detailAlert;
      const wasActive = targetItem?.status === 'active';
      const wasAck = targetItem?.status === 'acknowledged';
      const updated = await resolveAlert(resolveTarget, resolveNote);
      setItems((prev) =>
        prev.map((a) =>
          a.id === resolveTarget ? { ...a, ...updated, status: updated?.status || 'resolved' } : a
        )
      );
      setStatusCounts((prev) => ({
        ...prev,
        active: wasActive ? Math.max(0, prev.active - 1) : prev.active,
        acknowledged: wasAck ? Math.max(0, prev.acknowledged - 1) : prev.acknowledged,
        resolved: prev.resolved + 1,
      }));
      if (detailAlert?.id === resolveTarget) {
        setDetailAlert((prev) => (prev ? { ...prev, ...updated, status: 'resolved' } : prev));
        setDetailNote('');
      }
      setResolveTarget(null);
      setResolveNote('');
      pushToast({
        title: 'Alert resolved',
        description: 'Marked resolved and archived in audit trail.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Action blocked',
        description: err?.response?.data?.message || 'Could not resolve alert.',
        variant: 'error',
      });
    } finally {
      setSubmittingTransition(false);
    }
  };

  const handleInspect = async (id) => {
    setDetailNote('');
    const preview = items.find((a) => a.id === id) || null;
    if (preview) setDetailAlert(preview);
    setDetailLoading(true);
    try {
      const full = await alertsService.getDetail(id);
      if (full) setDetailAlert(full);
    } catch {
      // Keep preview if detail endpoint fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSyncObservations = async () => {
    setSyncing(true);
    try {
      const res = await alertsService.syncObservations('Chennai');
      pushToast({
        title: 'Observation rules synced',
        description: `${res?.created_alerts ?? 0} new verified BIS observation alert(s) generated.`,
        variant: 'success',
      });
      await Promise.all([loadAlertsPage(), refreshAlerts()]);
    } catch (err) {
      pushToast({
        title: 'Sync failed',
        description: err?.response?.data?.message || 'Admin authorization required to sync alerts.',
        variant: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('all');
    setSeverityFilter('all');
    setModuleFilter('all');
    setLocationFilter('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Screening Alerts & Audit Trail"
        title="Alert & Screening Queue"
        subtitle="Track BIS IS 10500:2012 station exceedance alerts and validated ML warning thresholds with immutable operator transition logs."
        badges={[
          { label: `${statusCounts.active} Active`, variant: 'critical' },
          { label: `${statusCounts.acknowledged} Acknowledged`, variant: 'warning' },
          { label: `${statusCounts.resolved} Resolved`, variant: 'success' },
        ]}
        isMock={pageIsMock}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleSyncObservations}
                disabled={syncing}
              >
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                {syncing ? 'Syncing BIS...' : 'Sync BIS Alerts'}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                loadAlertsPage();
                refreshAlerts();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>
        }
      />

      {!canWriteOperational && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
        >
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Viewer role (read-only): you can inspect alerts and audit logs, while acknowledge and
            resolve transitions require Analyst or Admin access.
          </span>
        </div>
      )}

      <DomainDisclaimer title="Alert Provenance & Regulatory Note">
        Verified database alerts tagged <strong>BIS Rule</strong> reflect measured groundwater or
        station water-quality parameter exceedances requiring laboratory confirmation. Demo fixtures
        remain isolated in offline/fallback mode.
      </DomainDisclaimer>

      <div className="ocean-panel space-y-3 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { key: 'all', label: 'All', count: statusCounts.total },
              { key: 'active', label: 'Active', count: statusCounts.active },
              { key: 'acknowledged', label: 'Acknowledged', count: statusCounts.acknowledged },
              { key: 'resolved', label: 'Resolved', count: statusCounts.resolved },
            ]}
            activeTab={statusFilter}
            onChange={(next) => {
              setStatusFilter(next);
              setPage(1);
            }}
          />
          <Button variant="ghost" size="sm" onClick={handleResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Severity"
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All severities' },
              { value: 'critical', label: 'Critical' },
              { value: 'high', label: 'High' },
              { value: 'warning', label: 'Warning' },
              { value: 'moderate', label: 'Moderate' },
              { value: 'low', label: 'Low' },
            ]}
          />
          <Select
            label="Module"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All modules' },
              { value: 'groundwater', label: 'Groundwater' },
              { value: 'scarcity', label: 'Water Scarcity' },
              { value: 'flooding', label: 'Flood Susceptibility' },
              { value: 'contamination', label: 'Water Contamination' },
            ]}
          />
          <Select
            label="Location"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Chennai locations' },
              ...(locations || []).map((loc) => ({
                value: loc.id,
                label: `${loc.name} (${loc.location_type})`,
              })),
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#7E96B5]">
              <span>From</span>
              <input
                type="date"
                aria-label="Alert created from date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-white/15 bg-[#050C1A] px-2.5 py-2 text-xs text-[#E8F1FF] focus:border-[#28D7FF] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#7E96B5]">
              <span>To</span>
              <input
                type="date"
                aria-label="Alert created to date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-white/15 bg-[#050C1A] px-2.5 py-2 text-xs text-[#E8F1FF] focus:border-[#28D7FF] focus:outline-none"
              />
            </label>
          </div>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <LoadingSkeleton lines={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAlertsPage} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No alerts match active filters"
          description="Adjust severity, module, location, status tab, or date bounds."
        />
      ) : (
        <div className="space-y-3">
          {items.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              canWrite={canWriteOperational}
              onInspect={handleInspect}
              onAcknowledge={(id) => handleAcknowledge(id)}
              onResolve={handleOpenResolveModal}
            />
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#050C1A]/60 px-4 py-2.5 text-xs text-[#A8BCD6]">
              <span>
                Page {page} of {totalPages} · {totalCount} matching alert(s)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Resolve Confirmation + Optional Operator Note Modal */}
      <Modal
        open={Boolean(resolveTarget)}
        onClose={() => {
          setResolveTarget(null);
          setResolveNote('');
        }}
        title="Resolve alert?"
        subtitle="Moves the alert into audit archive and logs an immutable transition."
        maxWidth="max-w-md"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setResolveTarget(null);
                setResolveNote('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={submittingTransition}
              onClick={handleConfirmResolve}
            >
              {submittingTransition ? 'Saving...' : 'Mark Resolved'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="leading-relaxed text-[#A8BCD6]">
            Confirm resolution after verifying station observations or field drainage remediation.
          </p>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#7E96B5]">
              Operator Note (Optional)
            </span>
            <textarea
              rows={3}
              value={resolveNote}
              onChange={(e) => setResolveNote(e.target.value)}
              placeholder="Document verification or field action taken..."
              className="w-full rounded-lg border border-white/15 bg-[#050C1A] px-3 py-2 text-xs text-[#E8F1FF] placeholder:text-[#5F7796] focus:border-[#28D7FF] focus:outline-none"
            />
          </label>
        </div>
      </Modal>

      {/* Alert Detail & Immutable Audit Trail Modal */}
      <Modal
        open={Boolean(detailAlert)}
        onClose={() => {
          setDetailAlert(null);
          setDetailNote('');
        }}
        title={detailAlert?.title || 'Alert Details'}
        subtitle={
          detailAlert
            ? `${detailAlert.location_name}${
                detailAlert.location_code ? ` · ${detailAlert.location_code}` : ''
              }`
            : undefined
        }
        maxWidth="max-w-2xl"
        footer={
          detailAlert && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDetailAlert(null);
                  setDetailNote('');
                }}
              >
                Close
              </Button>
              {canWriteOperational && detailAlert.status !== 'resolved' && (
                <div className="flex items-center gap-2">
                  {detailAlert.status === 'active' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={submittingTransition}
                      onClick={() => handleAcknowledge(detailAlert.id, detailNote)}
                    >
                      Acknowledge with Note
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={submittingTransition}
                    onClick={async () => {
                      const updated = await resolveAlert(detailAlert.id, detailNote);
                      setItems((prev) =>
                        prev.map((a) =>
                          a.id === detailAlert.id
                            ? { ...a, ...updated, status: 'resolved' }
                            : a
                        )
                      );
                      setDetailAlert((prev) =>
                        prev ? { ...prev, ...updated, status: 'resolved' } : prev
                      );
                      setDetailNote('');
                      pushToast({
                        title: 'Alert resolved',
                        description: 'Operator note archived in audit history.',
                        variant: 'success',
                      });
                    }}
                  >
                    Resolve Alert
                  </Button>
                </div>
              )}
            </div>
          )
        }
      >
        {detailAlert && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge
                level={detailAlert.severity === 'warning' ? 'moderate' : detailAlert.severity}
              />
              <span className="rounded bg-[#050C1A] px-2 py-0.5 font-mono text-[10px] uppercase text-[#28D7FF]">
                {detailAlert.module}
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-[#C8D6E8]">
                {detailAlert.status}
              </span>
              <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                Source: {detailAlert.source_type || (detailAlert.is_mock ? 'demo_fixture' : 'database')}
              </span>
              {detailAlert.source_reference && (
                <span className="font-mono text-[10px] text-[#7E96B5]">
                  Ref: {detailAlert.source_reference}
                </span>
              )}
            </div>

            <p className="rounded-lg border border-white/10 bg-[#050C1A]/60 p-3 text-xs leading-relaxed text-[#C8D6E8]">
              {detailAlert.message}
            </p>

            {detailAlert.prediction_summary && (
              <div className="rounded-lg border border-violet-400/25 bg-violet-500/10 p-3 text-xs">
                <p className="font-medium text-violet-200">Linked Prediction Summary</p>
                <p className="mt-1 text-[#C8D6E8]">
                  Value: {detailAlert.prediction_summary.predicted_value}{' '}
                  {detailAlert.prediction_summary.unit} · Risk Score:{' '}
                  {detailAlert.prediction_summary.risk_score} (
                  {detailAlert.prediction_summary.risk_level}) · Model:{' '}
                  {detailAlert.prediction_summary.model_version}
                </p>
              </div>
            )}

            {canWriteOperational && detailAlert.status !== 'resolved' && (
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#7E96B5]">
                  Operator Transition Note
                </span>
                <textarea
                  rows={2}
                  value={detailNote}
                  onChange={(e) => setDetailNote(e.target.value)}
                  placeholder="Optional inspection note before acknowledging or resolving..."
                  className="w-full rounded-lg border border-white/15 bg-[#050C1A] px-3 py-2 text-xs text-[#E8F1FF] placeholder:text-[#5F7796] focus:border-[#28D7FF] focus:outline-none"
                />
              </label>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#7E96B5]">
                Audit Trail ({detailLoading ? 'Loading...' : `${(detailAlert.audit_history || []).length} entries`})
              </h4>
              {(detailAlert.audit_history || []).length === 0 ? (
                <p className="rounded border border-white/10 bg-[#050C1A]/50 px-3 py-2 text-[11px] text-[#7E96B5]">
                  No operator transition entries recorded yet.
                </p>
              ) : (
                <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {detailAlert.audit_history.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded border border-white/10 bg-[#050C1A]/70 px-3 py-2 text-[11px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono uppercase text-[#28D7FF]">
                          {entry.action} ({entry.previous_status || 'init'} → {entry.new_status})
                        </span>
                        <span className="text-[#7E96B5]">{formatDateTime(entry.created_at)}</span>
                      </div>
                      <div className="mt-1 text-[#A8BCD6]">
                        Actor: {entry.actor_username || 'system'}
                        {entry.actor_role ? ` (${entry.actor_role})` : ''}
                      </div>
                      {entry.note && <p className="mt-1 text-[#E8F1FF]">{entry.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
