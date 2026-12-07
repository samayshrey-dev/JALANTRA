import { Bell, MapPin, Menu, Search, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAlerts } from '../../context/AlertContext';
import { useFilters } from '../../context/FilterContext';

const ROUTE_TITLES = {
  '/': 'Executive Overview',
  '/map': 'Spatial Risk Map',
  '/groundwater': 'Groundwater Analytics',
  '/scarcity': 'Water Scarcity Analytics',
  '/flooding': 'Flood Susceptibility Analytics',
  '/contamination': 'Water Quality Analytics',
  '/alerts': 'Alert Center',
  '/reports': 'Analytics & Reports',
};

export default function TopHeader({ onMenuOpen }) {
  const { pathname } = useLocation();
  const { activeCount } = useAlerts();
  const { studyCity, studyRegion, searchQuery, setSearchQuery } = useFilters();

  const pageTitle = ROUTE_TITLES[pathname] || 'JALNETRA';

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-800 bg-[#071020]/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="rounded-md border border-slate-800 bg-[#0B1528] p-1.5 text-slate-300 hover:border-slate-700 hover:text-white lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <h2 className="text-sm font-semibold text-slate-100 sm:text-base">{pageTitle}</h2>
        </div>

        <span className="hidden items-center gap-1.5 rounded border border-slate-800 bg-[#0B1528] px-2.5 py-1 text-xs text-slate-300 md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>
            {studyCity}, {studyRegion}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <label className="relative hidden sm:block">
          <span className="sr-only">Global location search</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter zones or stations..."
            className="w-44 rounded-md border border-slate-800 bg-[#0B1528] py-1.5 pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:w-56 focus:border-cyan-500 focus:outline-none lg:w-56"
          />
        </label>

        <Link
          to="/alerts"
          aria-label={`View alerts (${activeCount} active)`}
          className="relative rounded-md border border-slate-800 bg-[#0B1528] p-1.5 text-slate-300 hover:border-cyan-500/40 hover:text-white"
        >
          <Bell className="h-4 w-4" />
          {activeCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-2 rounded-md border border-slate-800 bg-[#0B1528] px-2.5 py-1">
          <User className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <div className="hidden text-left leading-tight md:block">
            <span className="block text-xs font-medium text-slate-200">Samay</span>
            <span className="block font-mono text-[10px] text-slate-400">Analyst · Phase 2</span>
          </div>
        </div>
      </div>
    </header>
  );
}
