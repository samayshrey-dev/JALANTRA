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
  '/flooding': 'Flood Susceptibility',
  '/contamination': 'Water Quality',
  '/alerts': 'Alert Center',
  '/reports': 'Reports & Exports',
  '/settings': 'Settings',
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
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-md sm:px-8"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="rounded border border-[#E2E8F0] bg-white p-1.5 text-[#475569] hover:border-[#CBD5E1] hover:text-[#0B1F3A] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h2 className="text-sm font-medium tracking-[-0.02em] text-[#0B1F3A] sm:text-base">
          {pageTitle}
        </h2>

        <span className="hidden items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs text-[#475569] md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />
          <span>
            {studyCity}, {studyRegion}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Interactive Command Search */}
        <div className="relative hidden sm:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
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
            className="w-48 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0B1F3A] placeholder:text-[#94A3B8] transition-all focus:w-64 focus:border-[#1677FF] focus:bg-white focus:outline-none"
          />

          {searchOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded border border-[#E2E8F0] bg-white p-2 shadow-xl">
              <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                Reference Locations
              </p>
              {matchedLocations.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-[#94A3B8]">No matching locations.</p>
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
                        className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[#334155] hover:bg-[#F1F5F9] hover:text-[#1677FF]"
                      >
                        <span className="truncate">{loc.name}</span>
                        <span className="ml-2 font-mono text-[10px] text-[#64748B]">
                          {loc.location_type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-2 border-t border-[#E2E8F0] px-2 pt-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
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
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[#334155] hover:bg-[#F1F5F9] hover:text-[#1677FF]"
                    >
                      <span>{route.label}</span>
                      <span className="font-mono text-[10px] text-[#64748B]">{route.tag}</span>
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
            className="relative rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[#475569] hover:border-[#CBD5E1] hover:text-[#0B1F3A]"
          >
            <Bell className="h-4 w-4" />
            {activeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-semibold text-white">
                {activeCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded border border-[#E2E8F0] bg-white p-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                <span className="text-xs font-medium text-[#0B1F3A]">
                  Active Notifications ({activeCount})
                </span>
                <Link
                  to="/alerts"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-[#1677FF] hover:underline"
                >
                  Open Queue
                </Link>
              </div>
              {activeAlerts.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  No active alerts remaining.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {activeAlerts.slice(0, 3).map((alert) => (
                    <li
                      key={alert.id}
                      className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
                    >
                      <p className="font-medium text-[#0B1F3A]">{alert.title}</p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-[#64748B]">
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
                          className="text-xs font-medium text-[#1677FF] hover:underline"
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
            className="flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 hover:border-[#CBD5E1]"
          >
            <User className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />
            <div className="hidden text-left leading-tight md:block">
              <span className="block text-xs font-medium text-[#0B1F3A]">{prefs.displayName}</span>
            </div>
            <ChevronDown className="hidden h-3 w-3 text-[#64748B] md:block" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-60 rounded border border-[#E2E8F0] bg-white p-2 shadow-xl">
              <div className="border-b border-[#E2E8F0] px-2.5 py-2">
                <p className="text-xs font-medium text-[#0B1F3A]">{prefs.displayName}</p>
                <p className="text-[11px] text-[#64748B]">{prefs.roleLabel}</p>
              </div>
              <div className="mt-1 space-y-0.5 text-xs">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[#334155] hover:bg-[#F1F5F9] hover:text-[#1677FF]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  Preferences &amp; Config
                </Link>
                <Link
                  to="/"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[#334155] hover:bg-[#F1F5F9] hover:text-[#1677FF]"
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
