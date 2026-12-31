import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GlobalLeague } from '../types';
import { LeagueLogo } from './Logos';

export function LeaguePillBar({
  leagues,
  activeSlug,
}: {
  leagues: GlobalLeague[];
  activeSlug?: string;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const topLeagues = leagues.filter((l) => l.tier === 'top');
  const moreLeagues = leagues.filter((l) => l.tier !== 'top');

  return (
    <div style={{ position: 'relative' }} ref={wrapRef}>
      <nav className="pb-league-strip" aria-label="Competitions">
        <Link to="/" className={`pb-league-pill ${!activeSlug ? 'active' : ''}`}>
          <span>All Matches</span>
        </Link>

        {topLeagues.map((league) => (
          <Link
            key={league.slug}
            to={`/league/${league.slug}`}
            className={`pb-league-pill ${activeSlug === league.slug ? 'active' : ''}`}
          >
            <LeagueLogo
              logoLight={league.logoLight}
              logoDark={league.logoDark}
              name={league.name}
              size={16}
            />
            <span>{league.shortName || league.name}</span>
          </Link>
        ))}

        {moreLeagues.length > 0 && (
          <button
            type="button"
            className="pb-league-pill"
            style={{ cursor: 'pointer' }}
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
          >
            <span>More ({moreLeagues.length})</span>
            <ChevronDown size={13} />
          </button>
        )}
      </nav>

      {moreOpen && moreLeagues.length > 0 && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 44,
            zIndex: 45,
            width: 260,
            background: 'var(--fm-card)',
            border: '1px solid var(--fm-border)',
            borderRadius: 14,
            boxShadow: 'var(--fm-shadow)',
            padding: 8,
            backdropFilter: 'blur(12px)',
          }}
        >
          {moreLeagues.map((league) => (
            <Link
              key={league.slug}
              to={`/league/${league.slug}`}
              className="fm-league-row"
              style={{ borderRadius: 9, padding: '8px 10px' }}
              onClick={() => setMoreOpen(false)}
            >
              <LeagueLogo
                logoLight={league.logoLight}
                logoDark={league.logoDark}
                name={league.name}
                size={18}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{league.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fm-text-muted)' }}>{league.country}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
