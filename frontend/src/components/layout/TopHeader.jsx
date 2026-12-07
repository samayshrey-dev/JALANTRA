import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, ExternalLink, MapPin, Menu, Search, Settings, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAlerts } from '../../context/AlertContext';
import { useFilters } from '../../context/FilterContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';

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

const QUICK_ROUTES = [
  { label: 'Dashboard Overview', to: '/dashboard', tag: 'Overview' },
  { label: 'Spatial Risk Map', to: '/map', tag: 'GIS' },
  { label: 'Groundwater Depletion', to: '/groundwater', tag: 'm bgl' },
  { label: 'Water Scarcity', to: '/scarcity', tag: 'MLD' },
  { label: 'Flood Intelligence', to: '/flooding', tag: 'Susceptibility' },
  { label: 'Water Quality', to: '/contamination', tag: 'Indicators' },
  { label: 'Alert Center', to: '/alerts', tag: 'Operations' },
  { label: 'Reports & Export', to: '/reports', tag: 'CSV' },
];

export default function TopHeader({ onMenuOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { alerts, activeCount, acknowledgeAlert } = useAlerts();
  const { studyCity, studyRegion, locations, setSelectedLocationId, searchQuery, setSearchQuery } =
    useFilters();
  const { prefs } = usePreferences();
  const { pushToast } = useToast();

  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const headerRef = useRef(null);

  useEffect(() => {
    const closeAll = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', closeAll);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', closeAll);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const pageTitle = ROUTE_TITLES[pathname] || 'JALNETRA';
  const query = searchQuery.trim().toLowerCase();
  const matchedLocations = query
    ? locations.filter(
        (l) => l.name.toLowerCase().includes(query) || l.code.toLowerCase().includes(query)
      )
    : locations.slice(0, 4);
  const matchedRoutes = query
    ? QUICK_ROUTES.filter(
        (r) => r.label.toLowerCase().includes(query) || r.tag.toLowerCase().includes(query)
      )
    : QUICK_ROUTES.slice(0, 4);

  const activeAlerts = alerts.filter((a) => a.status === 'active');

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#183052] bg-[#050B16]/95 px-4 backdrop-blur-md sm:px-6"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="rounded border border-[#183052] bg-[#091426] p-1.5 text-[#91A4BC] hover:border-[#24466D] hover:text-[#F5F8FF] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h2 className="text-sm font-medium tracking-[-0.02em] text-[#F5F8FF] sm:text-base">
          {pageTitle}
        </h2>

        <span className="hidden items-center gap-1.5 rounded border border-[#183052] bg-[#091426] px-2.5 py-1 text-xs text-[#91A4BC] md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
          <span className="text-[#F5F8FF]">
            {studyCity}, {studyRegion}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Interactive Command Search */}
        <div className="relative hidden sm:block">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#91A4BC]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search locations and modules"
            value={searchQuery}
            onFocus={() => {
              setSearchOpen(true);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Jump to location or module..."
            className="w-48 rounded border border-[#183052] bg-[#091426] py-1.5 pl-8 pr-2.5 text-xs text-[#F5F8FF] placeholder:text-[#647A96] transition-all focus:w-64 focus:border-[#28D7FF] focus:outline-none"
          />

          {searchOpen && (
            <div className="absolute right-0 top-full z-40 mt-1.5 w-80 rounded border border-[#24466D] bg-[#091426] p-2 shadow-2xl">
              <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#91A4BC]">
                Reference Locations
              </p>
              {matchedLocations.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-[#647A96]">No matching locations.</p>
              ) : (
                <ul className="space-y-0.5">
                  {matchedLocations.map((loc) => (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLocationId(loc.id);
                          setSearchOpen(false);
                          pushToast({
                            title: 'Active location updated',
                            description: `${loc.name} selected.`,
                          });
                        }}
                        className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[#C8D6E8] hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
                      >
                        <span className="truncate">{loc.name}</span>
                        <span className="ml-2 font-mono text-[10px] text-[#91A4BC]">
                          {loc.location_type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-2 border-t border-[#183052] px-2 pt-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-[#91A4BC]">
                Modules
              </p>
              <ul className="space-y-0.5">
                {matchedRoutes.map((route) => (
                  <li key={route.to}>
                    <button
                      type="button"
                      onClick={() => {
                        navigate(route.to);
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[#C8D6E8] hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
                    >
                      <span>{route.label}</span>
                      <span className="font-mono text-[10px] text-[#91A4BC]">{route.tag}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Interactive Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            aria-label={`View alerts (${activeCount} active)`}
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
              setSearchOpen(false);
            }}
            className="relative rounded border border-[#183052] bg-[#091426] p-1.5 text-[#91A4BC] hover:border-[#28D7FF]/50 hover:text-[#F5F8FF]"
          >
            <Bell className="h-4 w-4" />
            {activeCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-semibold text-white">
                {activeCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full z-40 mt-1.5 w-80 rounded border border-[#24466D] bg-[#091426] p-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#183052] pb-2">
                <span className="font-display text-xs font-semibold text-[#F5F8FF]">
                  Active Notifications ({activeCount})
                </span>
                <Link
                  to="/alerts"
                  onClick={() => setNotifOpen(false)}
                  className="font-mono text-[10px] text-[#28D7FF] hover:underline"
                >
                  Open Queue
                </Link>
              </div>
              {activeAlerts.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#91A4BC]">
                  No active alerts remaining.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {activeAlerts.slice(0, 3).map((alert) => (
                    <li
                      key={alert.id}
                      className="rounded border border-[#183052] bg-[#050B16] p-2.5 text-xs"
                    >
                      <p className="font-medium text-[#F5F8FF]">{alert.title}</p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-[#91A4BC]">
                          {alert.module} · {alert.severity}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await acknowledgeAlert(alert.id);
                            pushToast({
                              title: 'Alert acknowledged',
                              description: alert.title,
                              tone: 'success',
                            });
                          }}
                          className="font-mono text-[10px] text-[#28D7FF] hover:underline"
                        >
                          Acknowledge
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Interactive User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={profileOpen}
            aria-label="User profile menu"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
              setSearchOpen(false);
            }}
            className="flex items-center gap-2 rounded border border-[#183052] bg-[#091426] px-2.5 py-1 hover:border-[#24466D]"
          >
            <User className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
            <div className="hidden text-left leading-tight md:block">
              <span className="block text-xs font-medium text-[#F5F8FF]">{prefs.displayName}</span>
              <span className="block font-mono text-[10px] text-[#91A4BC]">{prefs.roleLabel}</span>
            </div>
            <ChevronDown className="hidden h-3 w-3 text-[#91A4BC] md:block" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded border border-[#24466D] bg-[#091426] p-2 shadow-2xl">
              <div className="border-b border-[#183052] px-2 py-2">
                <p className="text-xs font-semibold text-[#F5F8FF]">{prefs.displayName}</p>
                <p className="font-mono text-[10px] text-[#91A4BC]">{prefs.roleLabel}</p>
              </div>
              <div className="mt-1 space-y-0.5 text-xs">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-[#C8D6E8] hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  Preferences &amp; Config
                </Link>
                <Link
                  to="/"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-[#C8D6E8] hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Public Mission Page
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
