import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { GlobalLeague } from '../types';
import { LeagueLogo } from './Logos';

export function LeagueSidebar({
  leagues,
  activeSlug,
}: {
  leagues: GlobalLeague[];
  activeSlug?: string;
}) {
  const [allExpanded, setAllExpanded] = useState(true);

  const topLeagues = leagues.filter((l) => l.tier === 'top');
  const moreLeagues = leagues.filter((l) => l.tier !== 'top');

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="fm-card">
        <h2 className="fm-card-title">Top leagues</h2>
        <div style={{ paddingBottom: 8 }}>
          {topLeagues.map((league) => (
            <Link
              key={league.slug}
              to={`/league/${league.slug}`}
              className={`fm-league-row ${activeSlug === league.slug ? 'active' : ''}`}
            >
              <LeagueLogo
                logoLight={league.logoLight}
                logoDark={league.logoDark}
                name={league.name}
                size={22}
              />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {league.name}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="fm-card">
        <button
          type="button"
          className="fm-accordion-btn"
          onClick={() => setAllExpanded((v) => !v)}
          aria-expanded={allExpanded}
        >
          <span>All leagues ({leagues.length})</span>
          {allExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {allExpanded && (
          <div style={{ paddingBottom: 8, borderTop: '1px solid var(--fm-border-subtle)' }}>
            {moreLeagues.map((league) => (
              <Link
                key={league.slug}
                to={`/league/${league.slug}`}
                className={`fm-league-row ${activeSlug === league.slug ? 'active' : ''}`}
              >
                <LeagueLogo
                  logoLight={league.logoLight}
                  logoDark={league.logoDark}
                  name={league.name}
                  size={20}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      lineHeight: 1.25,
                    }}
                  >
                    {league.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--fm-text-muted)' }}>{league.country}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
