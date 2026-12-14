import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MODAL_BACKDROP_VARIANTS } from '../../motion/motionTokens';
import { X } from 'lucide-react';
import {
  Analytics01Icon,
  CloudAngledRainIcon,
  DashboardSpeed01Icon,
  DashboardSquare01Icon,
  DropletsIcon,
  FlaskConicalIcon,
  MapsGlobal01Icon,
  Notification01Icon,
  Settings02Icon,
} from '@hugeicons/core-free-icons';
import BranchedMenu from '../navigation/BranchedMenu';
import logoUrl from '../../assets/logo.svg';
import { useAlerts } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { activeCount } = useAlerts();
  const { isAdmin } = useAuth();

  const menuItems = useMemo(
    () => [
      {
        label: 'OVERVIEW',
        children: [
          {
            value: '/dashboard',
            label: 'Dashboard',
            icon: DashboardSquare01Icon,
          },
        ],
      },
      {
        label: 'INTELLIGENCE',
        children: [
          { value: '/map', label: 'Risk Map', icon: MapsGlobal01Icon },
          { value: '/compare', label: 'Compare Locations', icon: Analytics01Icon },
          { value: '/groundwater', label: 'Groundwater', icon: DropletsIcon },
          {
            value: '/scarcity',
            label: 'Water Scarcity',
            icon: DashboardSpeed01Icon,
          },
          {
            value: '/flooding',
            label: 'Flood Intelligence',
            icon: CloudAngledRainIcon,
          },
          { value: '/contamination', label: 'Water Quality', icon: FlaskConicalIcon },
        ],
      },
      {
        label: 'OPERATIONS',
        children: [
          {
            value: '/alerts',
            label: 'Alerts',
            icon: Notification01Icon,
            badge: activeCount,
          },
          { value: '/reports', label: 'Reports', icon: Analytics01Icon },
        ],
      },
      {
        label: 'SYSTEM',
        children: [
          { value: '/settings', label: 'Settings', icon: Settings02Icon },
          ...(isAdmin
            ? [{ value: '/admin/users', label: 'User Admin', icon: Settings02Icon }]
            : []),
        ],
      },
    ],
    [activeCount, isAdmin]
  );

  const handleSelect = (value) => {
    navigate(value);
    onClose?.();
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={MODAL_BACKDROP_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-30 bg-black/75 lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/10 bg-[#071725] transition-transform duration-200 lg:static lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
            <img src={logoUrl} alt="JALNETRA logo" className="h-7 w-7" />
            <div>
              <span className="block font-display text-sm font-medium tracking-[0.08em] text-white">
                JALNETRA
              </span>
              <span className="block text-[10px] tracking-[0.04em] text-[#A6AFB5]">
                Chennai Water Observatory
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded p-1 text-[#91A4BC] hover:bg-[#0B1F3A] hover:text-[#F5F8FF] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <BranchedMenu
            items={menuItems}
            defaultOpen={[0, 1, 2, 3]}
            defaultActive="/dashboard"
            activeValue={pathname}
            onSelect={handleSelect}
            color="#F4F1EA"
            accentColor="#62B6C9"
            lineColor="#31566B"
            width={236}
            rowHeight={36}
            indent={38}
            trunk={14}
            radius={10}
            lineWidth={1.5}
            fontSize={13}
            drawDuration={400}
            foldDuration={300}
          />
        </div>

        <div className="border-t border-white/10 p-3 text-[11px] text-[#A6AFB5]">
          <div className="rounded-sm border border-white/12 bg-[#102A3A] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-[#A6AFB5]">
                Study Area
              </span>
              <Link
                to="/"
                className="text-[10px] font-medium text-[#62B6C9] hover:underline"
              >
                Landing ↗
              </Link>
            </div>
            <p className="mt-1 font-medium text-white">Chennai, Tamil Nadu</p>
            <p className="text-[10px] text-[#A6AFB5]">GCC Reference · EPSG:4326</p>
          </div>
        </div>
      </aside>
    </>
  );
}
