import { FlaskConical } from 'lucide-react';
import { USE_MOCK_FALLBACK } from '../../services/apiClient';

export default function MockDataBanner({
  message = 'Mock Adapter Active — Sample figures shown for UI preview only. Not real Chennai environmental measurements.',
  className = '',
}) {
  if (!USE_MOCK_FALLBACK) return null;

  return (
    <div
      role="status"
      aria-label="Mock data indicator"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#28D7FF]/25 bg-[#0B1B34]/80 px-3.5 py-2 text-xs text-[#E2ECFA] ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#28D7FF]" aria-hidden="true" />
        <span className="inline-flex items-center rounded bg-[#1677FF]/25 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#28D7FF]">
          DEMO / MOCK DATA
        </span>
        <span className="text-[#A8BCD6]">{message}</span>
      </div>
      <span className="font-mono text-[11px] text-[#28D7FF]">is_mock: true</span>
    </div>
  );
}
