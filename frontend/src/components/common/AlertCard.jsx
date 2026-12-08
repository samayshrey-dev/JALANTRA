import { CheckCircle2, Clock, FileSearch, Lock, ShieldAlert } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BADGES = {
  active: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
  acknowledged: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
  resolved: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
};

const SOURCE_TYPE_META = {
  observation_rule: {
    label: 'BIS Rule',
    cls: 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200',
  },
  ml_prediction: {
    label: 'ML Prediction',
    cls: 'border-violet-400/30 bg-violet-500/10 text-violet-200',
  },
  demo_fixture: {
    label: 'Demo Mock',
    cls: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
  },
};

export default function AlertCard({
  alert,
  onAcknowledge,
  onResolve,
  onInspect,
  canWrite = true,
  compact = false,
}) {
  const statusClass = STATUS_BADGES[alert.status] || STATUS_BADGES.active;
  const sourceBadge = SOURCE_TYPE_META[alert.source_type] || (alert.is_mock ? SOURCE_TYPE_META.demo_fixture : null);

  return (
    <article className="ocean-panel rounded-lg p-4 transition-colors hover:border-white/25">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level={alert.severity === 'warning' ? 'moderate' : alert.severity} />
          <span className="rounded bg-[#050C1A] px-2 py-0.5 font-mono text-[10px] uppercase text-[#28D7FF]">
            {alert.module}
          </span>
          <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${statusClass}`}>
            {alert.status}
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
              alert.is_mock
                ? 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {alert.is_mock ? 'Mock' : 'Verified DB'}
          </span>
          {sourceBadge && !compact && (
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${sourceBadge.cls}`}>
              {sourceBadge.label}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 text-[11px] text-[#7E96B5]">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {formatDateTime(alert.created_at)}
        </span>
      </div>

      <h3 className="mt-2.5 text-sm font-medium text-[#F4F8FF]">{alert.title}</h3>
      {!compact && <p className="mt-1 text-xs leading-relaxed text-[#A8BCD6]">{alert.message}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-[#7E96B5]">
          <span>{alert.location_name}</span>
          {!compact && alert.acknowledged_by_username && (
            <span className="font-mono text-[10px] text-[#9AB0CD]">
              · Operator: {alert.acknowledged_by_username}
            </span>
          )}
        </div>
        {(onAcknowledge || onResolve || onInspect) && (
          <div className="flex flex-wrap items-center gap-2">
            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(alert.id)}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#C8D6E8] hover:bg-white/10"
              >
                <FileSearch className="h-3 w-3" />
                Inspect & Audit
              </button>
            )}
            {alert.status === 'active' && onAcknowledge && (
              <button
                type="button"
                disabled={!canWrite}
                title={
                  canWrite
                    ? 'Acknowledge active alert'
                    : 'Read-only viewer role cannot modify alerts'
                }
                onClick={() => onAcknowledge(alert.id)}
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {canWrite ? <ShieldAlert className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                Acknowledge
              </button>
            )}
            {alert.status !== 'resolved' && onResolve && (
              <button
                type="button"
                disabled={!canWrite}
                title={
                  canWrite ? 'Resolve alert' : 'Read-only viewer role cannot modify alerts'
                }
                onClick={() => onResolve(alert.id)}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {canWrite ? <CheckCircle2 className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                Resolve
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
