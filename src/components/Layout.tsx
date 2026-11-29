import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Activity,
  BellRing,
  Bot,
  CalendarDays,
  House,
  Info,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserRound,
  Wind,
  X,
} from 'lucide-react';
import { useAirQuality } from '../context/AppContext';
import { LocationSearch } from './LocationSearch';
import { formatTimestamp } from '../../shared/aqi';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/planner', label: 'Daily Planner', icon: CalendarDays },
  { to: '/indoor', label: 'Indoor Guide', icon: House },
  { to: '/insights', label: 'Insights', icon: Activity },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/profile', label: 'Family Profile', icon: UserRound },
  { to: '/about', label: 'About & Sources', icon: Info },
] as const;

const MOBILE_NAV = [NAV[0], NAV[1], NAV[2], NAV[4], NAV[5]];

function navClass({ isActive }: { isActive: boolean }): string {
  return `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-brand-600 text-white shadow-sm'
      : 'text-muted hover:bg-elevated hover:text-ink'
  }`;
}

export function Layout({ children }: { children: ReactNode }) {
  const { data, loading, refreshing, load, theme, toggleTheme, location } = useAirQuality();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    mobileNav.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white">
        Skip to main content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-2.5 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Wind className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight">AirWise AI</span>
            <span className="block text-[11px] text-muted">Family air companion</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 rounded-xl bg-elevated p-3 text-xs text-muted">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Privacy-first
          </p>
          <p className="mt-1">No medical data required. Preferences stay in your browser.</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="btn-secondary px-2.5 py-2 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
            <Link to="/" className="flex items-center gap-2 lg:hidden" aria-label="AirWise AI home">
              <Leaf className="h-5 w-5 text-brand-600 dark:text-brand-300" aria-hidden="true" />
              <span className="font-bold">AirWise</span>
            </Link>
            <div className="ml-auto hidden w-full max-w-sm sm:block">
              <LocationSearch />
            </div>
            <button type="button" onClick={toggleTheme} className="btn-secondary px-2.5" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing || loading}
              className="btn-secondary px-2.5"
              aria-label="Refresh air-quality data"
              title={data ? `Last updated ${formatTimestamp(data.observedAt)}` : 'Refresh data'}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>
          <div className="border-t border-line px-4 py-2 sm:hidden">
            <LocationSearch compact />
          </div>
          <nav
            ref={mobileNav}
            id="mobile-navigation"
            aria-label="Mobile navigation"
            hidden={!menuOpen}
            className="border-t border-line bg-surface px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-2">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={navClass}
                  onClick={() => {
                    setMenuOpen(false);
                    menuButton.current?.focus();
                  }}
                >
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          {children}
        </main>

        <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {MOBILE_NAV.map((item) =>
              item ? (
                <NavLink
                  key={item.to}
                  to={item.to}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${isActive ? 'text-brand-600 dark:text-brand-300' : 'text-muted'}`
                  }
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="truncate">{item.label.split(' ')[0]}</span>
                </NavLink>
              ) : null,
            )}
          </div>
        </nav>

        <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-muted sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
            <span>AirWise AI · Data: Open-Meteo CAMS ensemble · Index: US EPA AQI</span>
            <span>Viewing {location.name} · {data ? `updated ${formatTimestamp(data.observedAt)}` : 'awaiting data'}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
