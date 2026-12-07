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
      className={`flex min-h-screen bg-[#F7F9FC] text-[#0B1F3A] ${
        prefs.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader onMenuOpen={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-[1320px] flex-1 space-y-6 px-4 py-6 sm:px-8">
          <MockDataBanner />
          {children}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3.5 text-xs text-[#64748B] sm:px-8">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2">
            <span>
              JALNETRA® · Chennai, Tamil Nadu (GCC Reference) · Provisional 0.00–1.00 Risk Scale
            </span>
            <span className="font-mono text-[11px] text-[#64748B]">
              EPSG:4326 · Phase 2 Mock Mode
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
