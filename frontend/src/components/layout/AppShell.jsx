import { useState } from 'react';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import MockDataBanner from '../common/MockDataBanner';
import { usePreferences } from '../../context/PreferencesContext';

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { prefs } = usePreferences();

  return (
    <div
      className={`flex min-h-screen bg-[#050B16] text-[#F5F8FF] ${
        prefs.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="tech-grid-bg flex min-w-0 flex-1 flex-col">
        <TopHeader onMenuOpen={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
          <MockDataBanner />
          {children}
        </main>

        <footer className="border-t border-[#183052] bg-[#050B16]/90 px-4 py-3 text-[11px] text-[#91A4BC] sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              JALNETRA · Chennai, Tamil Nadu (GCC Reference) · Provisional 0.00–1.00 Risk Scale
            </span>
            <span className="font-mono text-[10px] text-[#647A96]">
              GeoJSON EPSG:4326 · Phase 2 Mock Mode
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
