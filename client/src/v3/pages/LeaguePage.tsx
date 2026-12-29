import { ExternalLink, Search, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal, setFollows } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import { formatRelativeTime, formatSeasonLabel, fromInputDate, toInputDate } from '../dateUtils';
import type {
  GlobalLeague,
  RealClubSummary,
  RealKnockoutBracketResponse,
  RealLeagueStandingsResponse,
  RealMatchSummaryCard,
  RealNewsArticle,
} from '../types';
import { KnockoutBracket } from '../components/KnockoutBracket';
import { LeagueSidebar } from '../components/LeagueSidebar';
import { LeagueLogo, TeamCrest } from '../components/Logos';
import { MatchRow } from '../components/MatchRow';

type LeagueTab = 'table' | 'knockout' | 'matches' | 'teams' | 'news';
const KNOCKOUT_SLUGS = new Set(['uefa.champions', 'uefa.europa', 'fifa.world', 'eng.fa', 'usa.1']);

export function LeaguePage() {
  const { slug = 'eng.1' } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const followedTeams = useAppSelector((s) => s.account.follows.teams);

  const [leagues, setLeagues] = useState<GlobalLeague[]>([]);
  const [tab, setTab] = useState<LeagueTab>('table');
  const [selectedSeason, setSelectedSeason] = useState<number | undefined>(undefined);

  const [standings, setStandings] = useState<RealLeagueStandingsResponse | null>(null);
  const [standingsLoading, setStandingsLoading] = useState(true);

  const [knockout, setKnockout] = useState<RealKnockoutBracketResponse | null>(null);
  const [knockoutLoading, setKnockoutLoading] = useState(false);

  const [teams, setTeams] = useState<RealClubSummary[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamFilter, setTeamFilter] = useState('');

  const [fixtures, setFixtures] = useState<RealMatchSummaryCard[]>([]);
  const [fixturesLoading, setFixturesLoading] = useState(false);
  const [fixtureDate, setFixtureDate] = useState<string>('');

  const [news, setNews] = useState<RealNewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);

  const [busyFollowId, setBusyFollowId] = useState<string | null>(null);
  const supportsKnockout = KNOCKOUT_SLUGS.has(slug);

  const activeLeague = useMemo(
    () => leagues.find((l) => l.slug === slug),
    [leagues, slug],
  );

  const followedIds = useMemo(
    () => new Set(followedTeams.map((t) => `${t.leagueSlug}:${t.teamId}`)),
    [followedTeams],
  );

  useEffect(() => {
    v3Api
      .getLeagues()
      .then((res) => setLeagues(res.leagues))
      .catch(() => {});
  }, []);

  // Reset season & filter when changing league
  useEffect(() => {
    setSelectedSeason(undefined);
    setTeamFilter('');
    setFixtureDate('');
    setTab('table');
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    setStandingsLoading(true);
    v3Api
      .getStandings(slug, selectedSeason)
      .then((res) => {
        if (!cancelled) {
          setStandings(res);
          if (selectedSeason === undefined && res.season) {
            setSelectedSeason(res.season);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setStandings(null);
      })
      .finally(() => {
        if (!cancelled) setStandingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, selectedSeason]);

  useEffect(() => {
    let cancelled = false;
    setTeamsLoading(true);
    v3Api
      .getLeagueTeams(slug)
      .then((res) => {
        if (!cancelled) setTeams(res.teams);
      })
      .catch(() => {
        if (!cancelled) setTeams([]);
      })
      .finally(() => {
        if (!cancelled) setTeamsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (tab !== 'matches') return;
    let cancelled = false;
    setFixturesLoading(true);
    v3Api
      .getLeagueFixtures(slug, fixtureDate || undefined)
      .then((res) => {
        if (!cancelled) setFixtures(res.matches);
      })
      .catch(() => {
        if (!cancelled) setFixtures([]);
      })
      .finally(() => {
        if (!cancelled) setFixturesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, tab, fixtureDate]);

  useEffect(() => {
    if (tab !== 'knockout' || !supportsKnockout) return;
    let cancelled = false;
    setKnockoutLoading(true);
    v3Api
      .getKnockoutBracket(slug, selectedSeason)
      .then((res) => {
        if (!cancelled) setKnockout(res);
      })
      .catch(() => {
        if (!cancelled) setKnockout(null);
      })
      .finally(() => {
        if (!cancelled) setKnockoutLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, tab, selectedSeason, supportsKnockout]);

  useEffect(() => {
    if (tab !== 'news') return;
    let cancelled = false;
    setNewsLoading(true);
    v3Api
      .getNews(slug)
      .then((res) => {
        if (!cancelled) setNews(res.articles);
      })
      .catch(() => {
        if (!cancelled) setNews([]);
      })
      .finally(() => {
        if (!cancelled) setNewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, tab]);

  const handleToggleFollow = async (club: {
    id: string;
    name: string;
    logo: string;
  }) => {
    if (!user) {
      dispatch(openAuthModal(`Sign in to follow ${club.name} and save it to your account.`));
      return;
    }
    setBusyFollowId(club.id);
    try {
      const updated = await v3Api.toggleFollowTeam(user.id, {
        leagueSlug: slug,
        teamId: club.id,
        teamName: club.name,
        teamLogo: club.logo,
      });
      dispatch(setFollows(updated));
    } finally {
      setBusyFollowId(null);
    }
  };

  const filteredTeams = useMemo(() => {
    const q = teamFilter.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q),
    );
  }, [teams, teamFilter]);

  const availableSeasons =
    standings?.availableSeasons ?? activeLeague?.availableSeasons ?? [2026, 2025, 2024, 2023, 2022];

  const leagueName = standings?.leagueName ?? activeLeague?.name ?? slug;
  const leagueCountry = standings?.country ?? activeLeague?.country ?? '';
  const logoLight = standings?.logoLight ?? activeLeague?.logoLight ?? '';
  const logoDark = standings?.logoDark ?? activeLeague?.logoDark ?? '';

  return (
    <div className="fm-page">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '245px minmax(0, 1fr)',
          gap: 18,
          alignItems: 'start',
        }}
        className="fm-league-layout"
      >
        <div className="fm-desktop-sidebar">
          <LeagueSidebar leagues={leagues} activeSlug={slug} />
        </div>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {/* League Header Card */}
          <div className="fm-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14,
                padding: '18px 20px 14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <LeagueLogo
                  logoLight={logoLight}
                  logoDark={logoDark}
                  name={leagueName}
                  size={44}
                />
                <div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>
                    {leagueName}
                  </h1>
                  <div style={{ fontSize: 13, color: 'var(--fm-text-secondary)', marginTop: 3 }}>
                    {leagueCountry}
                    {teams.length > 0 ? ` · ${teams.length} clubs` : ''}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label
                  htmlFor="league-season-select"
                  style={{ fontSize: 12.5, color: 'var(--fm-text-muted)', fontWeight: 600 }}
                >
                  Season
                </label>
                <select
                  id="league-season-select"
                  className="fm-select"
                  value={selectedSeason ?? availableSeasons[0]}
                  onChange={(e) => setSelectedSeason(Number(e.target.value))}
                >
                  {availableSeasons.map((yr) => (
                    <option key={yr} value={yr}>
                      {formatSeasonLabel(yr, slug)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="fm-tabs">
              <button
                type="button"
                className={`fm-tab ${tab === 'table' ? 'active' : ''}`}
                onClick={() => setTab('table')}
              >
                Table
              </button>
              {supportsKnockout && (
                <button
                  type="button"
                  className={`fm-tab ${tab === 'knockout' ? 'active' : ''}`}
                  onClick={() => setTab('knockout')}
                >
                  Knockout Bracket
                </button>
              )}
              <button
                type="button"
                className={`fm-tab ${tab === 'matches' ? 'active' : ''}`}
                onClick={() => setTab('matches')}
              >
                Matches
              </button>
              <button
                type="button"
                className={`fm-tab ${tab === 'teams' ? 'active' : ''}`}
                onClick={() => setTab('teams')}
              >
                All Teams{teams.length > 0 ? ` (${teams.length})` : ''}
              </button>
              <button
                type="button"
                className={`fm-tab ${tab === 'news' ? 'active' : ''}`}
                onClick={() => setTab('news')}
              >
                News
              </button>
            </div>
          </div>

          {/* KNOCKOUT BRACKET TAB */}
          {tab === 'knockout' && (
            <div>
              {knockoutLoading ? (
                <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)', fontSize: 13.5 }}>
                  Loading {leagueName} knockout bracket...
                </div>
              ) : (
                <KnockoutBracket
                  leagueSlug={slug}
                  seasonDisplay={knockout?.seasonDisplay ?? formatSeasonLabel(selectedSeason ?? availableSeasons[0], slug)}
                  rounds={knockout?.rounds ?? []}
                />
              )}
            </div>
          )}

          {/* TABLE TAB */}
          {tab === 'table' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {standingsLoading ? (
                <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)', fontSize: 13.5 }}>
                  Loading {leagueName} standings...
                </div>
              ) : !standings || standings.groups.length === 0 ? (
                <div className="fm-card fm-card-pad">
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    No table available for {formatSeasonLabel(selectedSeason ?? availableSeasons[0], slug)}
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
                    Try selecting another year in the Season dropdown above (for example, 2025 or 2024), or switch to the All Teams tab to browse every club and current squad.
                  </p>
                </div>
              ) : (
                standings.groups.map((group) => {
                  // Collect distinct zone notes for legend
                  const legendMap = new Map<string, string>();
                  for (const row of group.entries) {
                    if (row.noteDescription && row.noteColor && !legendMap.has(row.noteDescription)) {
                      legendMap.set(row.noteDescription, row.noteColor);
                    }
                  }

                  return (
                    <div key={group.groupName} className="fm-card">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '14px 18px',
                          borderBottom: '1px solid var(--fm-border-subtle)',
                          background: 'var(--fm-card-elevated)',
                        }}
                      >
                        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                          {group.groupName}
                        </h2>
                        <span className="mono" style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
                          {group.seasonDisplay} · {group.entries.length} teams
                        </span>
                      </div>

                      <div style={{ overflowX: 'auto' }}>
                        <table className="fm-table">
                          <thead>
                            <tr>
                              <th style={{ width: 42 }}>#</th>
                              <th>Team</th>
                              <th className="num">PL</th>
                              <th className="num">W</th>
                              <th className="num">D</th>
                              <th className="num">L</th>
                              <th className="num">GF:GA</th>
                              <th className="num">GD</th>
                              <th className="num">PTS</th>
                              <th style={{ width: 42 }} />
                            </tr>
                          </thead>
                          <tbody>
                            {group.entries.map((row) => {
                              const isFollowed = followedIds.has(`${slug}:${row.teamId}`);
                              return (
                                <tr key={row.teamId}>
                                  <td className="mono" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                                    <span
                                      style={{
                                        display: 'inline-block',
                                        width: 3,
                                        height: 16,
                                        borderRadius: 2,
                                        background: row.noteColor || 'transparent',
                                        marginRight: 8,
                                        verticalAlign: 'middle',
                                      }}
                                      title={row.noteDescription}
                                    />
                                    {row.rank}
                                  </td>
                                  <td>
                                    <Link
                                      to={`/team/${slug}/${row.teamId}`}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        textDecoration: 'none',
                                        color: 'var(--fm-text)',
                                        fontWeight: 600,
                                      }}
                                    >
                                      <TeamCrest
                                        logo={row.logo}
                                        name={row.teamName}
                                        abbreviation={row.abbreviation}
                                        size={22}
                                      />
                                      <span>{row.teamName}</span>
                                    </Link>
                                  </td>
                                  <td className="num mono">{row.played}</td>
                                  <td className="num mono">{row.won}</td>
                                  <td className="num mono">{row.drawn}</td>
                                  <td className="num mono">{row.lost}</td>
                                  <td className="num mono" style={{ color: 'var(--fm-text-secondary)' }}>
                                    {row.goalsFor}:{row.goalsAgainst}
                                  </td>
                                  <td className="num mono">
                                    {row.goalDifference > 0
                                      ? `+${row.goalDifference}`
                                      : row.goalDifference}
                                  </td>
                                  <td className="num mono" style={{ fontWeight: 800 }}>
                                    {row.points}
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleFollow({
                                          id: row.teamId,
                                          name: row.teamName,
                                          logo: row.logo,
                                        })
                                      }
                                      disabled={busyFollowId === row.teamId}
                                      aria-label={
                                        isFollowed ? `Unfollow ${row.teamName}` : `Follow ${row.teamName}`
                                      }
                                      style={{
                                        border: 'none',
                                        background: 'transparent',
                                        cursor: 'pointer',
                                        color: isFollowed ? 'var(--fm-amber)' : 'var(--fm-text-muted)',
                                        padding: 4,
                                      }}
                                    >
                                      <Star size={15} fill={isFollowed ? 'currentColor' : 'none'} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {legendMap.size > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 14,
                            padding: '12px 18px',
                            borderTop: '1px solid var(--fm-border-subtle)',
                            fontSize: 12,
                            color: 'var(--fm-text-secondary)',
                          }}
                        >
                          {Array.from(legendMap.entries()).map(([desc, color]) => (
                            <span
                              key={desc}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
                            >
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: 999,
                                  background: color,
                                }}
                              />
                              <span>{desc}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* MATCHES TAB */}
          {tab === 'matches' && (
            <div className="fm-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--fm-border-subtle)',
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 700 }}>
                  {fixtureDate ? `Fixtures on ${toInputDate(fixtureDate)}` : 'Recent & Upcoming Matches'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="date"
                    className="fm-select"
                    value={fixtureDate ? toInputDate(fixtureDate) : ''}
                    onChange={(e) => setFixtureDate(e.target.value ? fromInputDate(e.target.value) : '')}
                  />
                  {fixtureDate && (
                    <button
                      type="button"
                      className="fm-pill"
                      onClick={() => setFixtureDate('')}
                    >
                      Latest
                    </button>
                  )}
                </div>
              </div>

              {fixturesLoading ? (
                <div className="fm-card-pad" style={{ color: 'var(--fm-text-muted)', fontSize: 13.5 }}>
                  Loading matches...
                </div>
              ) : fixtures.length === 0 ? (
                <div className="fm-card-pad" style={{ color: 'var(--fm-text-secondary)', fontSize: 13.5 }}>
                  No fixtures scheduled on this date for {leagueName}. Pick another date or open any club in the All Teams tab to view its full season schedule.
                </div>
              ) : (
                fixtures.map((m) => <MatchRow key={m.id} match={m} showDate />)
              )}
            </div>
          )}

          {/* ALL TEAMS TAB */}
          {tab === 'teams' && (
            <div className="fm-card fm-card-pad">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    All {leagueName} Clubs ({filteredTeams.length})
                  </h2>
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--fm-text-secondary)' }}>
                    Click any club to view its complete current player roster and full season schedule.
                  </p>
                </div>

                <div style={{ position: 'relative', width: 240 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--fm-text-muted)',
                    }}
                  />
                  <input
                    type="search"
                    className="fm-field"
                    style={{ height: 36, paddingLeft: 32, borderRadius: 999 }}
                    placeholder="Filter clubs..."
                    value={teamFilter}
                    onChange={(e) => setTeamFilter(e.target.value)}
                  />
                </div>
              </div>

              {teamsLoading ? (
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13.5 }}>Loading clubs...</div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 12,
                  }}
                >
                  {filteredTeams.map((club) => {
                    const isFollowed = followedIds.has(`${slug}:${club.id}`);
                    return (
                      <div
                        key={club.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '12px 14px',
                          borderRadius: 12,
                          background: 'var(--fm-card-elevated)',
                          border: '1px solid var(--fm-border-subtle)',
                        }}
                      >
                        <Link
                          to={`/team/${slug}/${club.id}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 11,
                            textDecoration: 'none',
                            color: 'var(--fm-text)',
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          <TeamCrest
                            logo={club.logo}
                            name={club.name}
                            abbreviation={club.abbreviation}
                            size={34}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 13.5,
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {club.name}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
                              {club.abbreviation} · View squad ›
                            </div>
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleToggleFollow(club)}
                          disabled={busyFollowId === club.id}
                          className="fm-circle-btn"
                          style={{
                            width: 30,
                            height: 30,
                            color: isFollowed ? 'var(--fm-amber)' : 'var(--fm-text-muted)',
                            flexShrink: 0,
                          }}
                          title={isFollowed ? `Following ${club.name}` : `Follow ${club.name}`}
                          aria-label={isFollowed ? `Unfollow ${club.name}` : `Follow ${club.name}`}
                        >
                          <Star size={14} fill={isFollowed ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* NEWS TAB */}
          {tab === 'news' && (
            <div className="fm-card fm-card-pad">
              {newsLoading ? (
                <div style={{ color: 'var(--fm-text-muted)', fontSize: 13.5 }}>
                  Loading {leagueName} news...
                </div>
              ) : news.length === 0 ? (
                <div style={{ color: 'var(--fm-text-secondary)', fontSize: 13.5 }}>
                  No recent articles found for {leagueName}.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: 16,
                  }}
                >
                  {news.map((art) => (
                    <a
                      key={art.id}
                      href={art.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        textDecoration: 'none',
                        color: 'var(--fm-text)',
                        background: 'var(--fm-card-elevated)',
                        border: '1px solid var(--fm-border-subtle)',
                        borderRadius: 12,
                        overflow: 'hidden',
                      }}
                    >
                      {art.imageUrl && (
                        <img
                          src={art.imageUrl}
                          alt={art.headline}
                          style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
                          loading="lazy"
                        />
                      )}
                      <div style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35 }}>
                          {art.headline}
                        </div>
                        {art.description && (
                          <p
                            style={{
                              margin: 0,
                              fontSize: 12.5,
                              color: 'var(--fm-text-secondary)',
                              lineHeight: 1.45,
                            }}
                          >
                            {art.description}
                          </p>
                        )}
                        <div
                          className="fm-news-meta"
                          style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                          <span>{art.source}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(art.publishedIso)}</span>
                          <ExternalLink size={11} style={{ marginLeft: 'auto' }} />
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
