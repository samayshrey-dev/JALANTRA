import { NavLink } from 'react-router-dom';
import {
  Bell,
  CloudRain,
  Droplets,
  FileBarChart2,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  Map,
  X,
} from 'lucide-react';
import logoUrl from '../../assets/logo.svg';
import { useAlerts } from '../../context/AlertContext';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Risk Map', icon: Map },
  { to: '/groundwater', label: 'Groundwater', icon: Droplets },
  { to: '/scarcity', label: 'Water Scarcity', icon: Gauge },
  { to: '/flooding', label: 'Flood Analytics', icon: CloudRain },
  { to: '/contamination', label: 'Water Quality', icon: FlaskConical },
  { to: '/alerts', label: 'Alerts', icon: Bell, showCount: true },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

export default function Sidebar({ isOpen, onClose }) {
  const { activeCount } = useAlerts();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-[#071020] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex items-center gap-2.5">
            <img src={logoUrl} alt="JALNETRA logo" className="h-8 w-8" />
            <div>
              <span className="block text-sm font-semibold tracking-wide text-slate-100">
                JALNETRA
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                Water Intelligence
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Analytics Modules
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, showCount }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${
                  isActive
                    ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                    : 'border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </span>
              {showCount && activeCount > 0 && (
                <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                  {activeCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3 text-[11px] text-slate-400">
          <div className="rounded-md border border-slate-800 bg-[#091326] p-2.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Study Area
            </p>
            <p className="mt-0.5 font-medium text-slate-200">Chennai, Tamil Nadu</p>
            <p className="text-[10px] text-slate-400">GCC Reference · EPSG:4326</p>
          </div>
        </div>
      </aside>
    </>
  );
}
