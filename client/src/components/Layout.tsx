import { Activity, Compass, Moon, Star, Sun, Trophy, Zap } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/slices/uiSlice';

const NAV_ITEMS = [
  { to: '/', label: 'Live Center', icon: Activity, end: true },
  { to: '/standings', label: 'Standings', icon: Trophy, end: false },
  { to: '/explorer', label: 'Explorer', icon: Compass, end: false },
  { to: '/predictions', label: 'Predictions', icon: Zap, end: false },
  { to: '/following', label: 'Following', icon: Star, end: false },
];

export function Layout({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.ui.theme);
  const wsStatus = useAppSelector((s) => s.telemetry.wsStatus);
  const previewFallback = useAppSelector((s) => s.telemetry.previewFallbackActive);
  const clientP95Ms = useAppSelector((s) => s.telemetry.clientP95Ms);
  const serverMetrics = useAppSelector((s) => s.telemetry.serverMetrics);
  const profile = useAppSelector((s) => s.user.profile);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const statusText = previewFallback
    ? 'PREVIEW SIM'
    : wsStatus === 'connected'
      ? 'WS LIVE'
      : wsStatus === 'http-fallback'
        ? 'HTTP LIVE'
        : wsStatus.toUpperCase();

  const p95Display = clientP95Ms > 0 ? clientP95Ms : (serverMetrics?.latency.p95Ms ?? 0);

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark">AF</span>
            <span>All-Football</span>
          </NavLink>

          <nav className="nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="header-right">
            <div className="telemetry-pill mono" title="Stream status & measured p95 UI update latency">
              <span
                className={`dot ${
                  previewFallback || wsStatus === 'connected' || wsStatus === 'http-fallback'
                    ? 'pulse'
                    : 'warn'
                }`}
              />
              <span>{statusText}</span>
              <span>·</span>
              <span>p95 {p95Display.toFixed(1)}ms</span>
            </div>

            {profile && (
              <div className="telemetry-pill mono" title="Prediction coins & Pro status">
                <span>{profile.coins} pts</span>
                {profile.isPro && (
                  <span style={{ color: 'var(--accent-live)', fontWeight: 700 }}>PRO</span>
                )}
              </div>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              className="icon-btn"
              onClick={() => dispatch(toggleTheme())}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>

        <nav className="mobile-nav" aria-label="Mobile Navigation">
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="main-container">{children}</main>
    </div>
  );
}
