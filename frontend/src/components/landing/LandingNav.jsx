import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import logoUrl from '../../assets/logo.svg';

const NAV_LINKS = [
  { id: 'hero', label: 'Home' },
  { id: 'explore-map', label: 'Explore' },
  { id: 'story-groundwater', label: 'Groundwater' },
  { id: 'story-supply', label: 'Water Supply' },
  { id: 'story-flooding', label: 'Flooding' },
  { id: 'story-quality', label: 'Water Quality' },
  { id: 'about-jalnetra', label: 'About' },
];

export default function LandingNav({ onScrollToSection, readingProgressPct = 6 }) {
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
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#071725]/92 backdrop-blur-sm">
      <div
        aria-hidden="true"
        className="h-[2px] bg-[#62B6C9] transition-[width] duration-200 ease-out"
        style={{ width: `${readingProgressPct}%` }}
      />
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-3.5 sm:px-10">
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
            <span className="block font-display text-sm font-medium tracking-[0.14em] text-white">
              JALNETRA
            </span>
            <span className="hidden text-[11px] text-[#A6AFB5] xl:block">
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
              className="text-xs font-medium text-[#A6AFB5] transition-colors duration-150 hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {auth.isAuthenticated && auth.user ? (
            <Link
              to="/account"
              className="hidden items-center gap-1.5 text-xs font-medium text-[#A6AFB5] transition-colors hover:text-white sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
              <span>{auth.user.username}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden text-xs font-medium text-[#A6AFB5] transition-colors hover:text-white sm:inline-block"
            >
              Login
            </Link>
          )}

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#62B6C9]/60 bg-[#102A3A] px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:border-[#62B6C9] hover:bg-[#31566B]"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-sm border border-white/15 p-1.5 text-[#A6AFB5] hover:text-white lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#071725] px-5 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="rounded-sm px-2.5 py-2 text-left text-xs font-medium text-[#A6AFB5] hover:bg-[#102A3A] hover:text-white"
              >
                {item.label}
              </button>
            ))}
            <Link
              to={auth.isAuthenticated ? '/account' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="rounded-sm px-2.5 py-2 text-left text-xs font-medium text-[#62B6C9] hover:bg-[#102A3A]"
            >
              {auth.isAuthenticated ? 'Account' : 'Login'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
