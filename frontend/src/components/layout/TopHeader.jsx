import { Bell, MapPin, Menu, Search, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAlerts } from '../../context/AlertContext';
import { useFilters } from '../../context/FilterContext';

const ROUTE_TITLES = {
  '/dashboard': 'Executive Overview',
  '/map': 'Spatial Risk Map',
  '/groundwater': 'Groundwater Analytics',
  '/scarcity': 'Water Scarcity Analytics',
  '/flooding': 'Flood Susceptibility Intelligence',
  '/contamination': 'Water Quality Analytics',
  '/alerts': 'Alert Operations',
  '/reports': 'Analytics & Reports',
  '/settings': 'System Configuration',
};

export default function TopHeader({ onMenuOpen }) {
  const { pathname } = useLocation();
  const { activeCount } = useAlerts();
  const { studyCity, studyRegion, searchQuery, setSearchQuery } = useFilters();

  const pageTitle = ROUTE_TITLES[pathname] || 'JALNETRA';

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#183052] bg-[#050B16]/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="rounded border border-[#183052] bg-[#091426] p-1.5 text-[#91A4BC] hover:border-[#24466D] hover:text-[#F5F8FF] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h2 className="font-display text-sm font-semibold text-[#F5F8FF] sm:text-base">
          {pageTitle}
        </h2>

        <span className="hidden items-center gap-1.5 rounded border border-[#183052] bg-[#091426] px-2.5 py-1 text-xs text-[#91A4BC] md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
          <span className="text-[#F5F8FF]">
            {studyCity}, {studyRegion}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <label className="relative hidden sm:block">
          <span className="sr-only">Global location search</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#91A4BC]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter zones or stations..."
            className="w-44 rounded border border-[#183052] bg-[#091426] py-1.5 pl-8 pr-2.5 text-xs text-[#F5F8FF] placeholder:text-[#647A96] transition-all focus:w-56 focus:border-[#28D7FF] focus:outline-none lg:w-56"
          />
        </label>

        <Link
          to="/alerts"
          aria-label={`View alerts (${activeCount} active)`}
          className="relative rounded border border-[#183052] bg-[#091426] p-1.5 text-[#91A4BC] hover:border-[#28D7FF]/50 hover:text-[#F5F8FF]"
        >
          <Bell className="h-4 w-4" />
          {activeCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-2 rounded border border-[#183052] bg-[#091426] px-2.5 py-1">
          <User className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
          <div className="hidden text-left leading-tight md:block">
            <span className="block text-xs font-medium text-[#F5F8FF]">Samay</span>
            <span className="block font-mono text-[10px] text-[#91A4BC]">Analyst · Phase 2</span>
          </div>
        </div>
      </div>
    </header>
  );
}
