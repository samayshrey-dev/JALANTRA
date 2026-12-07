import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BADGES = {
  active: 'border-rose-200 bg-rose-50 text-rose-800',
  acknowledged: 'border-amber-200 bg-amber-50 text-amber-800',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

export default function AlertCard({ alert, onAcknowledge, onResolve, compact = false }) {
  const statusClass = STATUS_BADGES[alert.status] || STATUS_BADGES.active;

  return (
    <article className="rounded border border-[#E2E8F0] bg-white p-4 transition-colors hover:border-[#CBD5E1]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level={alert.severity === 'warning' ? 'moderate' : alert.severity} />
          <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#334155]">
            {alert.module}
          </span>
          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${statusClass}`}>
            {alert.status}
          </span>
        </div>
        <span className="flex items-center gap-1 text-[11px] text-[#64748B]">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {formatDateTime(alert.created_at)}
        </span>
      </div>

      <h3 className="mt-2.5 text-sm font-medium text-[#0B1F3A]">{alert.title}</h3>
      {!compact && <p className="mt-1 text-xs leading-relaxed text-[#475569]">{alert.message}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 text-xs">
        <span className="text-[#64748B]">{alert.location_name}</span>
        {(onAcknowledge || onResolve) && (
          <div className="flex items-center gap-2">
            {alert.status === 'active' && onAcknowledge && (
              <button
                type="button"
                onClick={() => onAcknowledge(alert.id)}
                className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
              >
                <ShieldAlert className="h-3 w-3" />
                Acknowledge
              </button>
            )}
            {alert.status !== 'resolved' && onResolve && (
              <button
                type="button"
                onClick={() => onResolve(alert.id)}
                className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3 w-3" />
                Resolve
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
