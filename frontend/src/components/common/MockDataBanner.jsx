import { FlaskConical } from 'lucide-react';
import { USE_MOCK_FALLBACK } from '../../services/apiClient';

export default function MockDataBanner({
  message = 'Mock Adapter Active — Placeholder values shown for UI verification only. Not real Chennai environmental measurements.',
  className = '',
}) {
  if (!USE_MOCK_FALLBACK) return null;

  return (
    <div
      role="status"
      aria-label="Mock data indicator"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-md border border-cyan-500/30 bg-cyan-500/5 px-3.5 py-2 text-xs text-cyan-200 ${className}`}
    >
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
        <span className="inline-flex items-center rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
          DEMO / MOCK DATA
        </span>
        <span className="text-slate-300">{message}</span>
      </div>
      <span className="font-mono text-[11px] text-slate-400">is_mock: true</span>
    </div>
  );
}
