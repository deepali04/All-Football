import { Moon, Sun } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/slices/uiSlice';

export function Layout({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.ui.theme);
  const wsStatus = useAppSelector((s) => s.telemetry.wsStatus);
  const clientP95Ms = useAppSelector((s) => s.telemetry.clientP95Ms);
  const serverMetrics = useAppSelector((s) => s.telemetry.serverMetrics);
  const profile = useAppSelector((s) => s.user.profile);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark">AF</span>
            <span>All-Football</span>
          </NavLink>

          <nav className="nav-links" aria-label="Primary Navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Live Center
            </NavLink>
            <NavLink
              to="/standings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Standings
            </NavLink>
            <NavLink
              to="/explorer"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Explorer
            </NavLink>
            <NavLink
              to="/predictions"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Predictions
            </NavLink>
            <NavLink
              to="/following"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Following
            </NavLink>
          </nav>

          <div className="header-right">
            <div className="telemetry-pill mono" title="Stream status & UI reconciliation p95 latency">
              <span className={`dot ${wsStatus === 'connected' || wsStatus === 'http-fallback' ? '' : 'warn'}`} />
              <span>
                {wsStatus === 'connected'
                  ? 'WS LIVE'
                  : wsStatus === 'http-fallback'
                    ? 'HTTP LIVE'
                    : wsStatus.toUpperCase()}
              </span>
              <span>·</span>
              <span>p95 {clientP95Ms > 0 ? `${clientP95Ms}ms` : `${serverMetrics?.latency.p95Ms ?? 0}ms`}</span>
            </div>

            {profile && (
              <div className="telemetry-pill mono" title="Prediction coins balance">
                <span>{profile.coins} pts</span>
              </div>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              className="icon-btn"
              onClick={() => dispatch(toggleTheme())}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">{children}</main>
    </div>
  );
}
