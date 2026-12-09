import { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import MockDataBanner from '../common/MockDataBanner';
import { usePreferences } from '../../context/PreferencesContext';
import { getDataSourceStatus, subscribeDataSourceStatus } from '../../services/apiClient';

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dsStatus, setDsStatus] = useState(getDataSourceStatus);
  const { prefs } = usePreferences();

  useEffect(() => subscribeDataSourceStatus(setDsStatus), []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const modeLabel =
    dsStatus.mode === 'live'
      ? 'EPSG:4326 · Live PostGIS API'
      : dsStatus.mode === 'offline_fallback'
        ? 'EPSG:4326 · Offline Mock Fallback'
        : 'EPSG:4326 · API-First Client';

  return (
    <div
      className={`flex min-h-screen bg-[#050C1A] text-[#F4F8FF] ${prefs.reducedMotion ? 'reduce-motion' : ''
        }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-[#1677FF] focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative flex min-w-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_top_right,rgba(22,119,255,0.09),transparent_55%)]">
        <TopHeader onMenuOpen={() => setSidebarOpen(true)} />

        <main id="main-content" className="mx-auto w-full max-w-[1340px] flex-1 space-y-6 px-4 py-6 sm:px-8">
          <MockDataBanner />
          {children}
        </main>

        <footer className="border-t border-white/10 bg-[#050C1A]/90 px-4 py-3.5 text-xs text-[#7E96B5] sm:px-8">
          <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-2">
            <span>
              JALNETRA® · Chennai, Tamil Nadu (GCC Reference) · Provisional 0.00–1.00 ML Risk Scale
            </span>
            <span className="font-mono text-[11px] text-[#7E96B5]">{modeLabel}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
