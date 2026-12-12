import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Bell, ChevronDown, ExternalLink, KeyRound, LogOut, MapPin, Menu, Search, Settings, Shield, User } from 'lucide-react';
import { MotionPopover } from '../../motion/MotionPrimitives';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAlerts } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';
import { useFilters } from '../../context/FilterContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';

const ROUTE_TITLES = {
  '/dashboard': 'Chennai Water Overview',
  '/map': 'Spatial Risk Map',
  '/groundwater': 'Groundwater Across Chennai',
  '/scarcity': "Understanding Chennai's Water Supply",
  '/flooding': 'Understanding Urban Flood Risk',
  '/contamination': 'Understanding Water Quality',
  '/alerts': 'Water Monitoring Alerts',
  '/reports': 'Reports and Insights',
  '/settings': 'Platform Settings',
  '/account': 'Account & Preferences',
  '/admin/users': 'User & Role Administration',
};

const QUICK_ROUTES = [
  { label: 'Dashboard Overview', to: '/dashboard', tag: 'Overview' },
  { label: 'Live Chennai Map', to: '/map', tag: 'GIS' },
  { label: 'Groundwater Depth', to: '/groundwater', tag: 'm below ground' },
  { label: 'Water Scarcity', to: '/scarcity', tag: 'MLD' },
  { label: 'Flood Susceptibility', to: '/flooding', tag: 'Terrain risk' },
  { label: 'Water Quality', to: '/contamination', tag: 'Indicators' },
  { label: 'Alert Center', to: '/alerts', tag: 'Operations' },
  { label: 'Reports & Export', to: '/reports', tag: 'CSV / JSON' },
];

export default function TopHeader({ onMenuOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { alerts, acknowledgeAlert } = useAlerts();
  const { user, isAuthenticated, isAdmin, canWriteOperational, logout } = useAuth();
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

  const activeAlerts = alerts.filter((a) => {
    if (a.status !== 'active') return false;
    if (prefs.notifySeverity === 'critical_only') return a.severity === 'critical';
    if (prefs.notifySeverity === 'high_critical') {
      return a.severity === 'high' || a.severity === 'critical';
    }
    return true;
  });
  const activeCount = activeAlerts.length;
  const headerName = isAuthenticated ? user.username : prefs.displayName;
  const headerRole = isAuthenticated ? `${user.role} role` : prefs.roleLabel;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/10 bg-[#071725]/92 px-4 backdrop-blur-sm sm:px-8"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="rounded-sm border border-white/15 bg-[#102A3A] p-1.5 text-[#A6AFB5] hover:border-white/30 hover:text-white lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h2 className="font-display text-sm font-medium tracking-[-0.02em] text-white sm:text-base">
          {pageTitle}
        </h2>

        <span className="hidden items-center gap-1.5 rounded-sm border border-white/12 bg-[#102A3A] px-3 py-1 text-xs text-[#A6AFB5] md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
          <span className="text-[#F4F1EA]">
            {studyCity}, {studyRegion}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative hidden sm:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E96B5]"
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
            placeholder="Jump to location or page..."
            className="w-48 rounded-sm border border-white/15 bg-[#102A3A] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-[#A6AFB5] transition-all focus:w-64 focus:border-[#62B6C9] focus:outline-none"
          />

          <AnimatePresence>
            {searchOpen && (
              <MotionPopover className="absolute right-0 top-full z-40 mt-2 w-80 rounded-sm border border-white/15 bg-[#102A3A] p-2 shadow-2xl">
                <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[#7E96B5]">
                  Chennai Reference Locations
                </p>
                {matchedLocations.length === 0 ? (
                  <p className="px-2 py-1.5 text-xs text-[#6B84A3]">No matching locations.</p>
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
                          className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[#C8D6E8] transition-colors duration-150 hover:bg-white/5 hover:text-[#42C7E8]"
                        >
                          <span className="truncate">{loc.name}</span>
                          <span className="ml-2 font-mono text-[10px] text-[#7E96B5]">
                            {loc.location_type}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <p className="mt-2 border-t border-white/10 px-2 pt-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#7E96B5]">
                  Pages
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
                        className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[#C8D6E8] transition-colors duration-150 hover:bg-white/5 hover:text-[#42C7E8]"
                      >
                        <span>{route.label}</span>
                        <span className="font-mono text-[10px] text-[#7E96B5]">{route.tag}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </MotionPopover>
            )}
          </AnimatePresence>
        </div>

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
            className="relative rounded-sm border border-white/15 bg-[#102A3A] p-2 text-[#A6AFB5] hover:border-white/30 hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {activeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-sm bg-rose-600 px-1 font-mono text-[10px] font-semibold text-white">
                {activeCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <MotionPopover className="absolute right-0 top-full z-40 mt-2 w-80 rounded-sm border border-white/15 bg-[#102A3A] p-3 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-medium text-white">
                    Active Notifications ({activeCount})
                  </span>
                  <Link
                    to="/alerts"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[#62B6C9] hover:underline"
                  >
                    Open Queue
                  </Link>
                </div>
                {activeAlerts.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#A6AFB5]">
                    No active alerts remaining.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {activeAlerts.slice(0, 3).map((alert) => (
                      <li
                        key={alert.id}
                        className="rounded-sm border border-white/10 bg-[#071725] p-2.5 text-xs"
                      >
                        <p className="font-medium text-white">{alert.title}</p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase text-[#A6AFB5]">
                            {alert.module} · {alert.severity}
                          </span>
                          {canWriteOperational && (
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
                              className="text-xs font-medium text-[#62B6C9] hover:underline"
                            >
                              Acknowledge
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </MotionPopover>
            )}
          </AnimatePresence>
        </div>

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
            className="flex items-center gap-2 rounded-sm border border-white/15 bg-[#102A3A] px-3 py-1.5 hover:border-white/30"
          >
            <User className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
            <div className="hidden text-left leading-tight md:block">
              <span className="block text-xs font-medium text-white">{headerName}</span>
            </div>
            <ChevronDown className="hidden h-3 w-3 text-[#A6AFB5] md:block" aria-hidden="true" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <MotionPopover className="absolute right-0 top-full z-40 mt-2 w-60 rounded-sm border border-white/15 bg-[#102A3A] p-2 shadow-2xl">
                <div className="border-b border-white/10 px-2.5 py-2">
                  <p className="text-xs font-medium text-white">{headerName}</p>
                  <p className="font-mono text-[11px] uppercase text-[#62B6C9]">{headerRole}</p>
                </div>
                <div className="mt-1 space-y-0.5 text-xs">
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[#C8D6E8] transition-colors duration-150 hover:bg-white/5 hover:text-[#42C7E8]"
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    Preferences &amp; Config
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin/users"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[#C8D6E8] transition-colors duration-150 hover:bg-white/5 hover:text-[#42C7E8]"
                    >
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      User &amp; Role Admin
                    </Link>
                  )}
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[#C8D6E8] transition-colors duration-150 hover:bg-white/5 hover:text-[#42C7E8]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Public Mission Page
                  </Link>
                  {isAuthenticated ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        setProfileOpen(false);
                        pushToast({ title: 'Signed out cleanly', tone: 'info' });
                        navigate('/login');
                      }}
                      className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-rose-300 transition-colors duration-150 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded px-2.5 py-1.5 font-medium text-[#42C7E8] transition-colors duration-150 hover:bg-white/5"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign In / Register
                    </Link>
                  )}
                </div>
              </MotionPopover>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
