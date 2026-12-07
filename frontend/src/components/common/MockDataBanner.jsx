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
      className={`flex flex-wrap items-center justify-between gap-2 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2 text-xs text-[#1E3A5F] ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#1677FF]" aria-hidden="true" />
        <span className="inline-flex items-center rounded bg-[#0B1F3A] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-white">
          DEMO / MOCK DATA
        </span>
        <span className="text-[#334155]">{message}</span>
      </div>
      <span className="font-mono text-[11px] text-[#1677FF]">is_mock: true</span>
    </div>
  );
}
