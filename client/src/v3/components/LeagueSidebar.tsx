import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import type { GlobalLeague } from '../types';
import { LeagueLogo, TeamCrest } from './Logos';

const EUROPE_TOP_5_SLUGS = new Set(['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1']);

export function LeagueSidebar({
  leagues,
  activeSlug,
}: {
  leagues: GlobalLeague[];
  activeSlug?: string;
}) {
  const [allExpanded, setAllExpanded] = useState(true);
  const followedTeams = useAppSelector((s) => s.account.follows.teams);

  const europeTop5 = leagues.filter((l) => EUROPE_TOP_5_SLUGS.has(l.slug));
  const otherLeagues = leagues.filter((l) => !EUROPE_TOP_5_SLUGS.has(l.slug));

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Following Clubs */}
      <div className="fm-card">
        <div className="fm-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Star
              size={14}
              color="var(--fm-accent)"
              fill={followedTeams.length > 0 ? 'var(--fm-accent)' : 'none'}
            />
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>Following</h2>
          </div>
          <Link
            to="/following"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--fm-accent)',
              textDecoration: 'none',
            }}
          >
            {followedTeams.length > 0 ? 'Manage ›' : 'Add ›'}
          </Link>
        </div>

        {followedTeams.length === 0 ? (
          <div style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--fm-text-secondary)', lineHeight: 1.45 }}>
            <Link to="/following" style={{ color: 'var(--fm-accent)', fontWeight: 600, textDecoration: 'none' }}>
              Follow clubs
            </Link>{' '}
            to pin them here.
          </div>
        ) : (
          <div style={{ padding: '6px 0' }}>
            {followedTeams.map((team) => (
              <Link
                key={`${team.leagueSlug}-${team.teamId}`}
                to={`/team/${team.leagueSlug}/${team.teamId}`}
                className="fm-league-row"
              >
                <TeamCrest logo={team.teamLogo} name={team.teamName} size={22} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {team.teamName}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Europe Top 5 */}
      <div className="fm-card">
        <h2 className="fm-card-title">Europe Top 5</h2>
        <div style={{ paddingBottom: 8 }}>
          {europeTop5.map((league) => (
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

      {/* All Other Leagues */}
      <div className="fm-card">
        <button
          type="button"
          className="fm-accordion-btn"
          onClick={() => setAllExpanded((v) => !v)}
          aria-expanded={allExpanded}
        >
          <span>All other leagues ({otherLeagues.length})</span>
          {allExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {allExpanded && (
          <div style={{ paddingBottom: 8, borderTop: '1px solid var(--fm-border-subtle)' }}>
            {otherLeagues.map((league) => (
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
