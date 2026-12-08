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
      className={`flex min-h-screen bg-[#050C1A] text-[#F4F8FF] ${
        prefs.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative flex min-w-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_top_right,rgba(22,119,255,0.09),transparent_55%)]">
        <TopHeader onMenuOpen={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-[1340px] flex-1 space-y-6 px-4 py-6 sm:px-8">
          <MockDataBanner />
          {children}
        </main>

        <footer className="border-t border-white/10 bg-[#050C1A]/90 px-4 py-3.5 text-xs text-[#7E96B5] sm:px-8">
          <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-2">
            <span>
              JALNETRA® · Chennai, Tamil Nadu (GCC Reference) · Provisional 0.00–1.00 Risk Scale
            </span>
            <span className="font-mono text-[11px] text-[#7E96B5]">
              EPSG:4326 · Phase 2 Demo Mode
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
