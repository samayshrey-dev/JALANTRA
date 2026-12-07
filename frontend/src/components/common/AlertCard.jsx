import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BADGES = {
  active: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  acknowledged: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  resolved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
};

export default function AlertCard({ alert, onAcknowledge, onResolve, compact = false }) {
  const statusClass = STATUS_BADGES[alert.status] || STATUS_BADGES.active;

  return (
    <article className="rounded-lg border border-slate-800 bg-[#0B1528] p-3.5 transition-colors hover:border-slate-700">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level={alert.severity === 'warning' ? 'moderate' : alert.severity} />
          <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
            {alert.module}
          </span>
          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${statusClass}`}>
            {alert.status}
          </span>
          {alert.is_mock && (
            <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
              MOCK
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 text-[11px] text-slate-400">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {formatDateTime(alert.created_at)}
        </span>
      </div>

      <h3 className="mt-2 text-sm font-medium text-slate-100">{alert.title}</h3>
      {!compact && <p className="mt-1 text-xs leading-relaxed text-slate-300">{alert.message}</p>}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-xs">
        <span className="text-slate-400">{alert.location_name}</span>
        {(onAcknowledge || onResolve) && (
          <div className="flex items-center gap-2">
            {alert.status === 'active' && onAcknowledge && (
              <button
                type="button"
                onClick={() => onAcknowledge(alert.id)}
                className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
              >
                <ShieldAlert className="h-3 w-3" />
                Acknowledge
              </button>
            )}
            {alert.status !== 'resolved' && onResolve && (
              <button
                type="button"
                onClick={() => onResolve(alert.id)}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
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
