import { useEffect, useState } from 'react';
import { Database, FlaskConical, WifiOff } from 'lucide-react';
import { getDataSourceStatus, subscribeDataSourceStatus } from '../../services/apiClient';

export default function MockDataBanner({
  message = 'Mock Adapter Active — Sample figures shown for UI preview only. Not real Chennai environmental measurements.',
  className = '',
}) {
  const [status, setStatus] = useState(getDataSourceStatus);

  useEffect(() => subscribeDataSourceStatus(setStatus), []);

  if (status.mode === 'live') {
    return (
      <div
        role="status"
        aria-label="Live data source indicator"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/[0.06] px-3.5 py-2 text-xs text-[#E2ECFA] ${className}`}
      >
        <div className="flex items-center gap-2.5">
          <Database className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="inline-flex items-center rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-300">
            VERIFIED POSTGIS DATA
          </span>
          <span className="text-[#C8D6E8]">
            Connected to live Django + PostGIS datasets for Chennai (GCC). Mock records remain isolated.
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300">is_mock: false</span>
      </div>
    );
  }

  if (status.mode === 'offline_fallback') {
    return (
      <div
        role="status"
        aria-label="Offline mock fallback indicator"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-100 ${className}`}
      >
        <div className="flex items-center gap-2.5">
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
          <span className="inline-flex items-center rounded bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-amber-200">
            OFFLINE MOCK FALLBACK
          </span>
          <span>
            Live Django backend unreachable ({status.fallbackReason || 'network unavailable'}). Displaying explicit mock fixtures.
          </span>
        </div>
        <span className="font-mono text-[11px] text-amber-200">is_mock: true</span>
      </div>
    );
  }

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
