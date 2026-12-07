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
      className={`flex flex-wrap items-center justify-between gap-2 rounded border border-[#24466D] bg-[#091426]/90 px-3.5 py-2 text-xs text-[#F5F8FF] ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <FlaskConical className="h-4 w-4 shrink-0 text-[#28D7FF]" aria-hidden="true" />
        <span className="inline-flex items-center rounded border border-[#28D7FF]/40 bg-[#1677FF]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#28D7FF]">
          DEMO / MOCK DATA
        </span>
        <span className="text-[#91A4BC]">{message}</span>
      </div>
      <span className="font-mono text-[11px] text-[#28D7FF]">is_mock: true</span>
    </div>
  );
}
