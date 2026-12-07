import { useState } from 'react';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import MockDataBanner from '../common/MockDataBanner';

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#050B16] text-[#F5F8FF]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="tech-grid-bg flex min-w-0 flex-1 flex-col">
        <TopHeader onMenuOpen={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
          <MockDataBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
