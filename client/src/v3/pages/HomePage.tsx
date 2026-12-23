import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Filter,
  Radio,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import {
  formatDateHeading,
  fromInputDate,
  shiftYmd,
  toInputDate,
  toYmd,
} from '../dateUtils';
import type { GlobalLeague, RealMatchesByDateResponse } from '../types';
import { LeagueSidebar } from '../components/LeagueSidebar';
import { LeagueLogo } from '../components/Logos';
import { MatchRow } from '../components/MatchRow';
import { RightRail } from '../components/RightRail';

export function HomePage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const followedTeams = useAppSelector((s) => s.account.follows.teams);

  const todayYmd = useMemo(() => toYmd(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayYmd);
  const [autoNotice, setAutoNotice] = useState<string | null>(null);
  const [userPickedDate, setUserPickedDate] = useState(false);

  const [leagues, setLeagues] = useState<GlobalLeague[]>([]);
  const [matchData, setMatchData] = useState<RealMatchesByDateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [liveOnly, setLiveOnly] = useState(false);
  const [byTime, setByTime] = useState(false);
  const [followingOnly, setFollowingOnly] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [collapsedLeagues, setCollapsedLeagues] = useState<Record<string, boolean>>({});

  useEffect(() => {
    v3Api
      .getLeagues()
      .then((res) => setLeagues(res.leagues))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const loadDate = async () => {
      try {
        const res = await v3Api.getMatchesByDate(selectedDate);
        if (cancelled) return;

        // On initial landing, if Today has 0 matches across our 16 leagues (e.g. mid-week holiday break),
        // smoothly locate the closest active matchday so the user immediately sees real matches.
        if (!userPickedDate && selectedDate === todayYmd && res.totalMatches === 0) {
          const offsets = [1, -1, 2, -2, 3, -3, 4, -4];
          let bestRes: RealMatchesByDateResponse | null = null;
          let bestDate = selectedDate;

          for (const offset of offsets) {
            const candidate = shiftYmd(todayYmd, offset);
            const probe = await v3Api.getMatchesByDate(candidate);
            if (cancelled) return;
            if (probe.totalMatches >= 4) {
              bestRes = probe;
              bestDate = candidate;
              break;
            }
            if (!bestRes && probe.totalMatches > 0) {
              bestRes = probe;
              bestDate = candidate;
            }
          }

          if (bestRes) {
            setSelectedDate(bestDate);
            setMatchData(bestRes);
            setAutoNotice(
              `No top-league fixtures scheduled for Today — showing nearest active matchday (${formatDateHeading(bestDate)}).`,
            );
            setLoading(false);
            return;
          }
        }

        setMatchData(res);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load fixtures');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadDate();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, todayYmd, userPickedDate]);

  const followedIds = useMemo(
    () => new Set(followedTeams.map((t) => t.teamId)),
    [followedTeams],
  );

  const filteredGroups = useMemo(() => {
    if (!matchData) return [];
    const q = filterText.trim().toLowerCase();

    return matchData.groups
      .map((group) => {
        const matches = group.matches.filter((m) => {
          if (liveOnly && m.state !== 'in') return false;
          if (followingOnly && !followedIds.has(m.home.id) && !followedIds.has(m.away.id)) {
            return false;
          }
          if (q) {
            const hay = `${group.leagueName} ${group.country} ${m.home.name} ${m.away.name}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...group, matches };
      })
      .filter((g) => g.matches.length > 0);
  }, [matchData, liveOnly, followingOnly, followedIds, filterText]);

  const flatChronological = useMemo(() => {
    const all = filteredGroups.flatMap((g) => g.matches);
    return [...all].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [filteredGroups]);

  const totalShown = filteredGroups.reduce((sum, g) => sum + g.matches.length, 0);

  const pickDate = (nextYmd: string) => {
    setUserPickedDate(true);
    setAutoNotice(null);
    setSelectedDate(nextYmd);
  };

  return (
    <div className="fm-page">
      <div className="fm-three-col">
        {/* Left Column: Top Leagues + All Leagues */}
        <LeagueSidebar leagues={leagues} />

        {/* Center Column: Date Bar, Filter Strip, Grouped Match Feed */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <div className="fm-card">
            <div className="fm-date-bar">
              <button
                type="button"
                className="fm-circle-btn"
                aria-label="Previous day"
                onClick={() => pickDate(shiftYmd(selectedDate, -1))}
              >
                <ChevronLeft size={16} />
              </button>

              <label className="fm-date-label-wrap" title="Pick a matchday">
                <Calendar size={15} style={{ color: 'var(--fm-text-secondary)' }} />
                <span>{formatDateHeading(selectedDate)}</span>
                <ChevronDown size={15} style={{ color: 'var(--fm-text-secondary)' }} />
                <input
                  type="date"
                  className="fm-date-native"
                  value={toInputDate(selectedDate)}
                  onChange={(e) => {
                    if (e.target.value) pickDate(fromInputDate(e.target.value));
                  }}
                />
              </label>

              <button
                type="button"
                className="fm-circle-btn"
                aria-label="Next day"
                onClick={() => pickDate(shiftYmd(selectedDate, 1))}
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="fm-filter-bar">
              <button
                type="button"
                className={`fm-pill ${liveOnly ? 'primary' : ''}`}
                onClick={() => setLiveOnly((v) => !v)}
              >
                <Radio size={13} />
                <span>Live{matchData && matchData.liveCount > 0 ? ` (${matchData.liveCount})` : ''}</span>
              </button>

              <button
                type="button"
                className={`fm-pill ${byTime ? 'active' : ''}`}
                onClick={() => setByTime((v) => !v)}
              >
                <Clock size={13} />
                <span>By time</span>
              </button>

              <button
                type="button"
                className={`fm-pill ${followingOnly ? 'active' : ''}`}
                onClick={() => {
                  if (!user && followedTeams.length === 0) {
                    dispatch(openAuthModal('Sign in to filter matches by your followed clubs.'));
                    return;
                  }
                  setFollowingOnly((v) => !v);
                }}
              >
                <Star size={13} />
                <span>Following</span>
              </button>

              <div
                style={{
                  position: 'relative',
                  marginLeft: 'auto',
                  minWidth: 160,
                  flex: '1 1 160px',
                  maxWidth: 230,
                }}
              >
                <Filter
                  size={13}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--fm-text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  type="search"
                  placeholder="Filter matches..."
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  className="fm-field"
                  style={{ height: 32, paddingLeft: 30, borderRadius: 999, fontSize: 12.5 }}
                />
              </div>
            </div>

            {autoNotice && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '9px 16px',
                  background: 'var(--fm-card-elevated)',
                  borderTop: '1px solid var(--fm-border-subtle)',
                  fontSize: 12.5,
                  color: 'var(--fm-text-secondary)',
                }}
              >
                <span>{autoNotice}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="fm-pill"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => pickDate(shiftYmd(todayYmd, -3))}
                  >
                    Recent Weekend
                  </button>
                  <button
                    type="button"
                    className="fm-pill"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => pickDate(todayYmd)}
                  >
                    View Today
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-danger)', fontSize: 13.5 }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="fm-card fm-card-pad" style={{ display: 'grid', gap: 12 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 46,
                    borderRadius: 10,
                    background: 'var(--fm-card-elevated)',
                    opacity: 0.65,
                  }}
                />
              ))}
            </div>
          ) : totalShown === 0 ? (
            <div className="fm-card fm-card-pad" style={{ textAlign: 'center', padding: '36px 20px' }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
                No matches found for {formatDateHeading(selectedDate)}
              </div>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
                {liveOnly
                  ? 'No games are live at this moment. Turn off the Live filter to view all scheduled and completed matches.'
                  : followingOnly
                    ? 'None of your followed clubs are playing on this date.'
                    : 'Jump to a nearby matchday or explore any league table and squad.'}
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {liveOnly && (
                  <button type="button" className="fm-pill active" onClick={() => setLiveOnly(false)}>
                    Show all matches
                  </button>
                )}
                {followingOnly && (
                  <button
                    type="button"
                    className="fm-pill active"
                    onClick={() => setFollowingOnly(false)}
                  >
                    Show all clubs
                  </button>
                )}
                <button
                  type="button"
                  className="fm-pill"
                  onClick={() => pickDate(shiftYmd(selectedDate, -3))}
                >
                  ← 3 Days Earlier
                </button>
                <button
                  type="button"
                  className="fm-pill"
                  onClick={() => pickDate(shiftYmd(selectedDate, 3))}
                >
                  3 Days Later →
                </button>
                <Link to="/league/usa.1" className="fm-pill" style={{ textDecoration: 'none' }}>
                  Explore MLS
                </Link>
                <Link to="/league/eng.1" className="fm-pill" style={{ textDecoration: 'none' }}>
                  Explore Premier League
                </Link>
              </div>
            </div>
          ) : byTime ? (
            <div className="fm-card">
              <div className="fm-league-group-header" style={{ cursor: 'default' }}>
                <span>All matches by kickoff time ({flatChronological.length})</span>
              </div>
              {flatChronological.map((m) => (
                <MatchRow key={`${m.leagueSlug}-${m.id}`} match={m} />
              ))}
            </div>
          ) : (
            filteredGroups.map((group) => {
              const isCollapsed = !!collapsedLeagues[group.leagueSlug];
              return (
                <div key={group.leagueSlug} className="fm-card">
                  <div className="fm-league-group-header">
                    <Link
                      to={`/league/${group.leagueSlug}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                        textDecoration: 'none',
                        color: 'var(--fm-text)',
                        minWidth: 0,
                      }}
                    >
                      <LeagueLogo
                        logoLight={group.logoLight}
                        logoDark={group.logoDark}
                        name={group.leagueName}
                        size={20}
                      />
                      <span style={{ color: 'var(--fm-text-secondary)', fontWeight: 500 }}>
                        {group.country}
                      </span>
                      <span style={{ color: 'var(--fm-text-muted)' }}>-</span>
                      <span style={{ fontWeight: 700 }}>{group.leagueName}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedLeagues((prev) => ({
                          ...prev,
                          [group.leagueSlug]: !prev[group.leagueSlug],
                        }))
                      }
                      aria-label={isCollapsed ? `Expand ${group.leagueName}` : `Collapse ${group.leagueName}`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--fm-text-secondary)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: 4,
                      }}
                    >
                      <span className="mono" style={{ fontSize: 11.5 }}>
                        {group.matches.length}
                      </span>
                      {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div>
                      {group.matches.map((m) => (
                        <MatchRow key={m.id} match={m} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* Right Column: Live ESPN News + Mini Standings Carousel */}
        <RightRail />
      </div>
    </div>
  );
}
