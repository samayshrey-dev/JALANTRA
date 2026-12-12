import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoUrl from '../../assets/logo.svg';

const NAV_LINKS = [
  { id: 'hero', label: 'Home' },
  { id: 'explore-map', label: 'Explore' },
  { id: 'challenge-groundwater', label: 'Groundwater' },
  { id: 'challenge-scarcity', label: 'Water Supply' },
  { id: 'challenge-flooding', label: 'Flooding' },
  { id: 'challenge-contamination', label: 'Water Quality' },
  { id: 'about-jalnetra', label: 'About' },
];

export default function LandingNav({ onScrollToSection, readingProgressPct = 10 }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  let auth = { isAuthenticated: false, user: null };
  try {
    auth = useAuth();
  } catch {
    auth = { isAuthenticated: false, user: null };
  }

  const handleNavClick = (id) => {
    setMobileOpen(false);
    onScrollToSection?.(id);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-[#050C1A]/88 backdrop-blur-md">
      <div
        aria-hidden="true"
        className="h-[2px] bg-[#42C7E8] transition-[width] duration-200 ease-out"
        style={{ width: `${readingProgressPct}%` }}
      />
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('hero');
          }}
          className="flex items-center gap-3 text-left"
        >
          <img src={logoUrl} alt="JALNETRA" className="h-7 w-7" />
          <div className="leading-tight">
            <span className="block font-display text-sm font-medium tracking-[0.16em] text-[#F4F8FC]">
              JALNETRA
            </span>
            <span className="hidden text-[11px] text-[#A5B5C8] xl:block">
              India Water Intelligence Initiative · Chennai
            </span>
          </div>
        </a>

        <nav aria-label="Landing navigation" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className="text-xs font-medium text-[#A5B5C8] transition-colors duration-150 hover:text-[#F4F8FC]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {auth.isAuthenticated && auth.user ? (
            <Link
              to="/account"
              className="hidden items-center gap-1.5 text-xs font-medium text-[#A5B5C8] transition-colors hover:text-[#F4F8FC] sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 text-[#42C7E8]" aria-hidden="true" />
              <span>{auth.user.username}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden text-xs font-medium text-[#A5B5C8] transition-colors hover:text-[#F4F8FC] sm:inline-block"
            >
              Sign In
            </Link>
          )}

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#42C7E8]/55 bg-[#168BCE]/20 px-3.5 py-1.5 text-xs font-medium text-[#F4F8FC] transition-colors duration-150 hover:border-[#42C7E8] hover:bg-[#168BCE]/35"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#42C7E8]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded border border-white/15 p-1.5 text-[#A5B5C8] hover:text-[#F4F8FC] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#071224] px-4 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="rounded px-2.5 py-2 text-left text-xs font-medium text-[#A5B5C8] hover:bg-white/[0.05] hover:text-[#F4F8FC]"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <Link
              to={auth.isAuthenticated ? '/account' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="text-xs text-[#A5B5C8] hover:text-[#F4F8FC]"
            >
              {auth.isAuthenticated ? `Profile (${auth.user?.username})` : 'Sign In'}
            </Link>
            <Link
              to="/map"
              onClick={() => setMobileOpen(false)}
              className="text-xs font-medium text-[#42C7E8]"
            >
              Open Full Map →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
