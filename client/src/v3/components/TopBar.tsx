import { LogOut, Moon, Search, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal, signOut } from '../../store/slices/accountSlice';
import { toggleTheme } from '../../store/slices/uiSlice';
import { v3Api } from '../api';
import { signOutFirebase } from '../firebase';
import type { RealSearchResponse } from '../types';
import { LeagueLogo, PlayerAvatar, TeamCrest } from './Logos';

export function TopBar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const theme = useAppSelector((s) => s.ui.theme);
  const user = useAppSelector((s) => s.account.user);
  const followsCount = useAppSelector(
    (s) => s.account.follows.teams.length + s.account.follows.players.length,
  );

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RealSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Ctrl+K / Cmd+K global search shortcut (FotMob style)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await v3Api.search(trimmed);
        setResults(res);
      } catch {
        setResults(null);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <header className="fm-header">
      <div className="fm-header-inner">
        <div className="fm-header-left">
          <Link to="/" className="fm-brand">
            <span>GOALMATE</span>
          </Link>

          <div className="fm-search-box" ref={searchWrapRef}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 13,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--fm-text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              ref={inputRef}
              id="global-search-input"
              className="fm-search-input"
              type="search"
              placeholder="Search leagues, clubs, players..."
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
            />
            <span className="fm-search-kbd mono">Ctrl K</span>

            {open && query.trim().length >= 2 && (
              <div className="fm-search-dropdown">
                {searching && (
                  <div style={{ padding: '12px 10px', fontSize: 13, color: 'var(--fm-text-muted)' }}>
                    Searching real clubs &amp; players...
                  </div>
                )}

                {!searching && results && (
                  <>
                    {results.leagues.length > 0 && (
                      <div>
                        <div className="fm-search-section-title">Leagues</div>
                        {results.leagues.map((l) => (
                          <button
                            key={l.slug}
                            type="button"
                            className="fm-search-item"
                            onClick={() => {
                              setOpen(false);
                              setQuery('');
                              navigate(`/league/${l.slug}`);
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <LeagueLogo logoLight={l.logoLight} logoDark={l.logoDark} name={l.name} size={20} />
                              <span style={{ fontWeight: 600 }}>{l.name}</span>
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>{l.country}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {results.teams.length > 0 && (
                      <div>
                        <div className="fm-search-section-title">Teams</div>
                        {results.teams.map((t) => (
                          <button
                            key={`${t.leagueSlug}-${t.id}`}
                            type="button"
                            className="fm-search-item"
                            onClick={() => {
                              setOpen(false);
                              setQuery('');
                              navigate(`/team/${t.leagueSlug}/${t.id}`);
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <TeamCrest logo={t.logo} name={t.name} abbreviation={t.abbreviation} size={22} />
                              <span style={{ fontWeight: 600 }}>{t.name}</span>
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>{t.leagueName}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {results.players.length > 0 && (
                      <div>
                        <div className="fm-search-section-title">Players</div>
                        {results.players.map((p) => (
                          <button
                            key={`${p.leagueSlug}-${p.id}`}
                            type="button"
                            className="fm-search-item"
                            onClick={() => {
                              setOpen(false);
                              setQuery('');
                              navigate(`/player/${p.leagueSlug}/${p.teamId}/${p.id}`);
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <PlayerAvatar src={p.headshot} name={p.fullName} size={24} />
                              <span>
                                <strong style={{ fontWeight: 600 }}>{p.fullName}</strong>{' '}
                                <span className="mono" style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
                                  #{p.jersey} · {p.position}
                                </span>
                              </span>
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>{p.teamName}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {results.leagues.length === 0 &&
                      results.teams.length === 0 &&
                      results.players.length === 0 && (
                        <div style={{ padding: '12px 10px', fontSize: 13, color: 'var(--fm-text-muted)' }}>
                          No matches found for &ldquo;{query}&rdquo;. Try a club like Inter Miami, Arsenal, or LAFC.
                        </div>
                      )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <nav className="fm-nav" aria-label="Primary navigation">
          <NavLink to="/" end className={({ isActive }) => `fm-nav-link ${isActive ? 'active' : ''}`}>
            Matches
          </NavLink>
          <NavLink to="/news" className={({ isActive }) => `fm-nav-link ${isActive ? 'active' : ''}`}>
            News
          </NavLink>
          <NavLink to="/predictions" className={({ isActive }) => `fm-nav-link ${isActive ? 'active' : ''}`}>
            Predictions
          </NavLink>
          <NavLink to="/following" className={({ isActive }) => `fm-nav-link ${isActive ? 'active' : ''}`}>
            Following{followsCount > 0 ? ` (${followsCount})` : ''}
          </NavLink>
          <NavLink to="/stream" className={({ isActive }) => `fm-nav-link ${isActive ? 'active' : ''}`}>
            Stream Lab
          </NavLink>
        </nav>

        <div className="fm-header-right">
          {user ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Link
                to="/following"
                className="fm-pill"
                style={{ textDecoration: 'none', color: 'var(--fm-text)' }}
                title={`Signed in as ${user.email}`}
              >
                <User size={13} />
                <span>{user.username}</span>
              </Link>
              <button
                type="button"
                className="fm-circle-btn"
                onClick={() => {
                  void signOutFirebase();
                  dispatch(signOut());
                }}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              id="header-signin-btn"
              type="button"
              className="fm-pill active"
              onClick={() => dispatch(openAuthModal())}
            >
              <User size={13} />
              <span>Sign in</span>
            </button>
          )}

          <button
            id="theme-toggle-btn"
            type="button"
            className="fm-circle-btn"
            onClick={() => dispatch(toggleTheme())}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
