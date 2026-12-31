import axios from 'axios';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import { GLOBAL_LEAGUE_MAP, GLOBAL_LEAGUES, type GlobalLeagueConfig } from './leagues.js';
import type {
  KnockoutRound,
  KnockoutTie,
  RealClubSummary,
  RealKnockoutBracketResponse,
  RealLeagueLeaderPlayer,
  RealLeagueMatchesGroup,
  RealLeaguePlayerStatsResponse,
  RealLeagueStandingsResponse,
  RealLeagueStatCategory,
  RealLineupEntry,
  RealMatchDetailResponse,
  RealMatchStatRow,
  RealMatchState,
  RealMatchSummaryCard,
  RealMatchTimelineEvent,
  RealNewsArticle,
  RealPlayerDetailResponse,
  RealPlayerStatsSummary,
  RealRosterPlayer,
  RealSearchResponse,
  RealStandingEntry,
  RealStandingsGroup,
  RealTeamDetailResponse,
} from './types.js';
import type { PlayerPhotoService } from './playerPhotoService.js';

const ESPN_SITE_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const ESPN_V2_BASE = 'https://site.api.espn.com/apis/v2/sports/soccer';
const HTTP_HEADERS = { 'User-Agent': 'GoalMate-v3/3.0' };

function normalizeHex(raw: string | undefined, fallback = '#262626'): string {
  if (!raw) return fallback;
  const clean = raw.replace(/^#/, '').trim();
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean}` : fallback;
}

function resolveTeamLogo(teamObj: any, fallbackId?: string): string {
  const direct =
    teamObj?.logo ??
    teamObj?.logos?.find((l: any) => Array.isArray(l?.rel) && l.rel.includes('default'))?.href ??
    teamObj?.logos?.[0]?.href;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const id = String(teamObj?.id ?? fallbackId ?? '').trim();
  return id ? `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` : '';
}

function toPositionGroup(posRaw: string | undefined): RealRosterPlayer['positionGroup'] {
  const p = (posRaw ?? '').toUpperCase();
  if (p === 'G' || p === 'GK' || p.includes('GOAL')) return 'Goalkeepers';
  if (p === 'D' || p.startsWith('D') || p.includes('DEF') || p.includes('BACK')) return 'Defenders';
  if (p === 'M' || p.startsWith('M') || p.includes('MID')) return 'Midfielders';
  return 'Forwards';
}

function formatYmdToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function parseStatVal(stats: Array<{ name?: string; value?: number }> | undefined, name: string): number {
  const found = stats?.find((s) => s.name === name);
  return typeof found?.value === 'number' && Number.isFinite(found.value) ? Math.round(found.value) : 0;
}

function parseRosterStat(athlete: Record<string, unknown>, statName: string): number {
  const stats = (athlete.statistics as { splits?: { categories?: Array<{ stats?: Array<{ name?: string; value?: number }> }> } } | undefined)?.splits?.categories ?? [];
  for (const cat of stats) {
    const found = cat.stats?.find((s) => s.name === statName);
    if (typeof found?.value === 'number' && Number.isFinite(found.value)) {
      return Math.round(found.value);
    }
  }
  return 0;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export class EspnGlobalService {
  // In-memory secondary index of loaded players so global Search immediately finds real players (incl. MLS)
  private readonly playerIndex = new Map<string, RealRosterPlayer>();

  constructor(private readonly cache: ICacheAdapter) {}

  getLeagues(): GlobalLeagueConfig[] {
    return GLOBAL_LEAGUES;
  }

  getLeague(slug: string): GlobalLeagueConfig | undefined {
    return GLOBAL_LEAGUE_MAP.get(slug);
  }

  private mapScoreboardEvent(ev: any, league: GlobalLeagueConfig): RealMatchSummaryCard | null {
    const comp = ev?.competitions?.[0];
    const competitors: any[] = comp?.competitors ?? [];
    const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
    const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
    if (!home?.team || !away?.team) return null;

    const statusObj = ev?.status ?? comp?.status;
    const stateRaw = statusObj?.type?.state;
    const state: RealMatchState = stateRaw === 'in' ? 'in' : stateRaw === 'post' ? 'post' : 'pre';
    const shortDetail =
      statusObj?.type?.shortDetail ??
      statusObj?.type?.detail ??
      (state === 'post' ? 'FT' : state === 'in' ? `${statusObj?.displayClock ?? ''}` : '');

    const extractScore = (raw: any): string => {
      if (raw === null || raw === undefined) return '0';
      if (typeof raw === 'object') {
        return String(raw.displayValue ?? raw.value ?? '0');
      }
      return String(raw);
    };

    return {
      id: String(ev.id),
      leagueSlug: league.slug,
      leagueName: league.name,
      leagueLogoLight: league.logoLight,
      leagueLogoDark: league.logoDark,
      country: league.country,
      dateIso: ev.date ?? new Date().toISOString(),
      state,
      statusDetail: String(shortDetail),
      clock: String(statusObj?.displayClock ?? ''),
      venue: String(comp?.venue?.fullName ?? ''),
      home: {
        id: String(home.team.id ?? ''),
        name: String(home.team.displayName ?? home.team.name ?? 'Home'),
        shortName: String(home.team.shortDisplayName ?? home.team.displayName ?? 'Home'),
        abbreviation: String(home.team.abbreviation ?? 'HOM').slice(0, 4).toUpperCase(),
        logo: resolveTeamLogo(home.team),
        color: normalizeHex(home.team.color),
        score: state === 'pre' ? undefined : extractScore(home.score),
        winner: Boolean(home.winner ?? home.score?.winner),
        form: typeof home.form === 'string' ? home.form : undefined,
      },
      away: {
        id: String(away.team.id ?? ''),
        name: String(away.team.displayName ?? away.team.name ?? 'Away'),
        shortName: String(away.team.shortDisplayName ?? away.team.displayName ?? 'Away'),
        abbreviation: String(away.team.abbreviation ?? 'AWY').slice(0, 4).toUpperCase(),
        logo: resolveTeamLogo(away.team),
        color: normalizeHex(away.team.color),
        score: state === 'pre' ? undefined : extractScore(away.score),
        winner: Boolean(away.winner ?? away.score?.winner),
        form: typeof away.form === 'string' ? away.form : undefined,
      },
    };
  }

  /**
   * Fetch real matches for a given YYYYMMDD date (or default scoreboard window) across selected/all leagues.
   */
  async getMatchesByDate(dateYmd?: string, leagueSlug?: string): Promise<{
    date: string;
    totalMatches: number;
    liveCount: number;
    groups: RealLeagueMatchesGroup[];
  }> {
    const cleanDate =
      dateYmd && /^\d{8}$/.test(dateYmd.replace(/-/g, ''))
        ? dateYmd.replace(/-/g, '')
        : formatYmdToday();

    const targetLeagues = leagueSlug
      ? [GLOBAL_LEAGUE_MAP.get(leagueSlug)].filter((l): l is GlobalLeagueConfig => Boolean(l))
      : GLOBAL_LEAGUES;

    const cacheKey = `v3:matches:${cleanDate}:${leagueSlug ?? 'all'}`;
    const cached = await this.cache.get<{
      date: string;
      totalMatches: number;
      liveCount: number;
      groups: RealLeagueMatchesGroup[];
    }>(cacheKey);
    if (cached) return cached;

    const settled = await Promise.allSettled(
      targetLeagues.map(async (league): Promise<RealLeagueMatchesGroup | null> => {
        const url = `${ESPN_SITE_BASE}/${league.slug}/scoreboard?dates=${cleanDate}`;
        const res = await axios.get(url, { timeout: 4500, headers: HTTP_HEADERS });
        const events: any[] = res.data?.events ?? [];
        const matches = events
          .map((ev) => this.mapScoreboardEvent(ev, league))
          .filter((m): m is RealMatchSummaryCard => m !== null);

        if (matches.length === 0) return null;
        return {
          leagueSlug: league.slug,
          leagueName: league.name,
          country: league.country,
          logoLight: league.logoLight,
          logoDark: league.logoDark,
          matches,
        };
      }),
    );

    const groups = settled
      .map((r) => (r.status === 'fulfilled' ? r.value : null))
      .filter((g): g is RealLeagueMatchesGroup => g !== null);

    let totalMatches = 0;
    let liveCount = 0;
    for (const g of groups) {
      totalMatches += g.matches.length;
      liveCount += g.matches.filter((m) => m.state === 'in').length;
    }

    const result = { date: cleanDate, totalMatches, liveCount, groups };
    const ttl = liveCount > 0 ? 20 : 90;
    await this.cache.set(cacheKey, result, ttl);
    return result;
  }

  /**
   * Fetch recent/upcoming fixtures for a single league (when viewing League -> Matches tab).
   */
  async getLeagueFixtures(leagueSlug: string, dateYmd?: string): Promise<RealMatchSummaryCard[]> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return [];

    const suffix = dateYmd && /^\d{8}$/.test(dateYmd.replace(/-/g, '')) ? `?dates=${dateYmd.replace(/-/g, '')}` : '';
    const cacheKey = `v3:league-fixtures:${leagueSlug}:${suffix || 'default'}`;
    const cached = await this.cache.get<RealMatchSummaryCard[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get(`${ESPN_SITE_BASE}/${league.slug}/scoreboard${suffix}`, {
        timeout: 4500,
        headers: HTTP_HEADERS,
      });
      const events: any[] = res.data?.events ?? [];
      const matches = events
        .map((ev) => this.mapScoreboardEvent(ev, league))
        .filter((m): m is RealMatchSummaryCard => m !== null);
      await this.cache.set(cacheKey, matches, 60);
      return matches;
    } catch {
      return [];
    }
  }

  /**
   * Fetch real year-wise grouped standings (supports MLS Eastern/Western Conferences, World Cup groups, 36-club UCL, etc.).
   */
  async getStandings(leagueSlug: string, season?: number): Promise<RealLeagueStandingsResponse | null> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return null;

    const chosenSeason = season && Number.isFinite(season) ? season : league.availableSeasons[0];
    const cacheKey = `v3:standings:${league.slug}:${chosenSeason}`;
    const cached = await this.cache.get<RealLeagueStandingsResponse>(cacheKey);
    if (cached) return cached;

    const fetchForYear = async (yr?: number): Promise<any | null> => {
      try {
        const qs = yr ? `?season=${yr}` : '';
        const res = await axios.get(`${ESPN_V2_BASE}/${league.slug}/standings${qs}`, {
          timeout: 4500,
          headers: HTTP_HEADERS,
        });
        return res.data;
      } catch {
        return null;
      }
    };

    let raw = await fetchForYear(season);
    if (!raw?.children || raw.children.length === 0) {
      raw = await fetchForYear(undefined);
    }

    const children: any[] = raw?.children ?? [];
    const groups: RealStandingsGroup[] = [];

    for (const child of children) {
      const rawEntries: any[] = child?.standings?.entries ?? [];
      if (rawEntries.length === 0) continue;

      const entries: RealStandingEntry[] = rawEntries.map((entry, idx) => {
        const stats = entry.stats ?? [];
        const rank = parseStatVal(stats, 'rank') || idx + 1;
        return {
          rank,
          teamId: String(entry.team?.id ?? idx),
          teamName: String(entry.team?.displayName ?? entry.team?.name ?? 'Club'),
          shortName: String(entry.team?.shortDisplayName ?? entry.team?.displayName ?? 'Club'),
          abbreviation: String(entry.team?.abbreviation ?? 'CLB').slice(0, 4).toUpperCase(),
          logo: resolveTeamLogo(entry.team),
          played: parseStatVal(stats, 'gamesPlayed'),
          won: parseStatVal(stats, 'wins'),
          drawn: parseStatVal(stats, 'ties'),
          lost: parseStatVal(stats, 'losses'),
          goalsFor: parseStatVal(stats, 'pointsFor'),
          goalsAgainst: parseStatVal(stats, 'pointsAgainst'),
          goalDifference: parseStatVal(stats, 'pointDifferential'),
          points: parseStatVal(stats, 'points'),
          noteDescription: entry.note?.description ? String(entry.note.description) : undefined,
          noteColor: entry.note?.color ? normalizeHex(String(entry.note.color)) : undefined,
        };
      });

      entries.sort((a, b) => a.rank - b.rank || b.points - a.points || b.goalDifference - a.goalDifference);

      groups.push({
        groupName: String(child.name ?? league.name),
        seasonDisplay: String(child.standings?.seasonDisplayName ?? `${chosenSeason}`),
        entries,
      });
    }

    const response: RealLeagueStandingsResponse = {
      leagueSlug: league.slug,
      leagueName: league.name,
      country: league.country,
      logoLight: league.logoLight,
      logoDark: league.logoDark,
      season: chosenSeason,
      availableSeasons: league.availableSeasons,
      groups,
    };

    if (groups.length > 0) {
      await this.cache.set(cacheKey, response, 300);
    }
    return response;
  }

  /**
   * Fetch ALL real clubs in a league (e.g., all 30 MLS clubs, all 20 EPL clubs, all 20 LaLiga clubs).
   */
  async getLeagueTeams(leagueSlug: string): Promise<RealClubSummary[]> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return [];

    const cacheKey = `v3:teams:${league.slug}`;
    const cached = await this.cache.get<RealClubSummary[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get(`${ESPN_SITE_BASE}/${league.slug}/teams?limit=100`, {
        timeout: 4500,
        headers: HTTP_HEADERS,
      });
      const rawTeams: any[] = res.data?.sports?.[0]?.leagues?.[0]?.teams ?? [];
      const clubs: RealClubSummary[] = rawTeams
        .map((wrap) => wrap.team)
        .filter(Boolean)
        .map((t) => ({
          id: String(t.id),
          leagueSlug: league.slug,
          leagueName: league.name,
          name: String(t.displayName ?? t.name),
          shortName: String(t.shortDisplayName ?? t.displayName ?? t.name),
          abbreviation: String(t.abbreviation ?? 'CLB').slice(0, 4).toUpperCase(),
          logo: resolveTeamLogo(t),
          color: normalizeHex(t.color),
          location: String(t.location ?? ''),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (clubs.length > 0) {
        await this.cache.set(cacheKey, clubs, 1800);
      }
      return clubs;
    } catch {
      return [];
    }
  }

  /**
   * Fetch complete real club profile, full 30+ player current squad roster, and full season schedule.
   */
  async getTeamDetail(leagueSlug: string, teamId: string): Promise<RealTeamDetailResponse | null> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return null;

    const cacheKey = `v3:team:${league.slug}:${teamId}`;
    const cached = await this.cache.get<RealTeamDetailResponse>(cacheKey);
    if (cached) return cached;

    try {
      const [teamRes, rosterRes, schedRes] = await Promise.allSettled([
        axios.get(`${ESPN_SITE_BASE}/${league.slug}/teams/${teamId}`, { timeout: 4500, headers: HTTP_HEADERS }),
        axios.get(`${ESPN_SITE_BASE}/${league.slug}/teams/${teamId}/roster`, { timeout: 4500, headers: HTTP_HEADERS }),
        axios.get(`${ESPN_SITE_BASE}/${league.slug}/teams/${teamId}/schedule`, { timeout: 4500, headers: HTTP_HEADERS }),
      ]);

      const teamObj = teamRes.status === 'fulfilled' ? teamRes.value.data?.team : null;
      if (!teamObj) return null;

      const club: RealClubSummary = {
        id: String(teamObj.id ?? teamId),
        leagueSlug: league.slug,
        leagueName: league.name,
        name: String(teamObj.displayName ?? teamObj.name ?? 'Club'),
        shortName: String(teamObj.shortDisplayName ?? teamObj.displayName ?? 'Club'),
        abbreviation: String(teamObj.abbreviation ?? 'CLB').slice(0, 4).toUpperCase(),
        logo: resolveTeamLogo(teamObj, teamId),
        color: normalizeHex(teamObj.color),
        location: String(teamObj.location ?? ''),
      };

      const rawAthletes: any[] =
        rosterRes.status === 'fulfilled' ? (rosterRes.value.data?.athletes ?? []) : [];

      const roster: RealRosterPlayer[] = rawAthletes.map((a) => {
        const pos = String(a.position?.displayName ?? a.position?.name ?? a.position?.abbreviation ?? 'Midfielder');
        const player: RealRosterPlayer = {
          id: String(a.id),
          fullName: String(a.fullName ?? a.displayName ?? 'Player'),
          shortName: String(a.shortName ?? a.displayName ?? 'Player'),
          jersey: String(a.jersey ?? '—'),
          position: String(a.position?.abbreviation ?? pos.slice(0, 3).toUpperCase()),
          positionGroup: toPositionGroup(a.position?.abbreviation ?? pos),
          age: typeof a.age === 'number' ? a.age : null,
          height: String(a.displayHeight ?? '—'),
          weight: String(a.displayWeight ?? '—'),
          nationality: String(a.citizenship ?? a.flag?.alt ?? '—'),
          flagUrl: a.flag?.href ? String(a.flag.href) : undefined,
          headshot: a.headshot?.href ? String(a.headshot.href) : undefined,
          teamId: club.id,
          teamName: club.name,
          teamLogo: club.logo,
          leagueSlug: league.slug,
          appearances: parseRosterStat(a, 'appearances'),
          goals: parseRosterStat(a, 'totalGoals'),
          assists: parseRosterStat(a, 'goalAssists'),
          yellowCards: parseRosterStat(a, 'yellowCards'),
          redCards: parseRosterStat(a, 'redCards'),
        };
        this.playerIndex.set(`${league.slug}:${player.id}`, player);
        return player;
      });

      const rawEvents: any[] =
        schedRes.status === 'fulfilled' ? (schedRes.value.data?.events ?? []) : [];
      const schedule = rawEvents
        .map((ev) => this.mapScoreboardEvent(ev, league))
        .filter((m): m is RealMatchSummaryCard => m !== null);

      const response: RealTeamDetailResponse = {
        club,
        recordSummary: String(teamObj.record?.items?.[0]?.summary ?? ''),
        standingSummary: String(teamObj.standingSummary ?? ''),
        venue: String(teamObj.franchise?.venue?.fullName ?? ''),
        roster,
        schedule,
      };

      await this.cache.set(cacheKey, response, 600);
      return response;
    } catch {
      return null;
    }
  }

  /**
   * Fetch full real match detail (stats, timeline keyEvents, lineups, formation, commentary).
   */
  async getMatchDetail(leagueSlug: string, eventId: string): Promise<RealMatchDetailResponse | null> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return null;

    const cacheKey = `v3:match:${league.slug}:${eventId}`;
    const cached = await this.cache.get<RealMatchDetailResponse>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get(`${ESPN_SITE_BASE}/${league.slug}/summary?event=${eventId}`, {
        timeout: 5000,
        headers: HTTP_HEADERS,
      });
      const data = res.data;
      const headerComp = data?.header?.competitions?.[0];
      const competitors: any[] = headerComp?.competitors ?? [];
      const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
      const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
      if (!home?.team || !away?.team) return null;

      const stateRaw = headerComp?.status?.type?.state;
      const state: RealMatchState = stateRaw === 'in' ? 'in' : stateRaw === 'post' ? 'post' : 'pre';

      const match: RealMatchSummaryCard = {
        id: String(eventId),
        leagueSlug: league.slug,
        leagueName: league.name,
        leagueLogoLight: league.logoLight,
        leagueLogoDark: league.logoDark,
        country: league.country,
        dateIso: String(headerComp?.date ?? new Date().toISOString()),
        state,
        statusDetail: String(headerComp?.status?.type?.shortDetail ?? ''),
        clock: String(headerComp?.status?.displayClock ?? ''),
        venue: String(data?.gameInfo?.venue?.fullName ?? ''),
        home: {
          id: String(home.team.id ?? ''),
          name: String(home.team.displayName ?? home.team.name ?? 'Home'),
          shortName: String(home.team.shortDisplayName ?? home.team.displayName ?? 'Home'),
          abbreviation: String(home.team.abbreviation ?? 'HOM').slice(0, 4).toUpperCase(),
          logo: resolveTeamLogo(home.team),
          color: normalizeHex(home.team.color),
          score: state === 'pre' ? undefined : String(home.score ?? '0'),
          winner: Boolean(home.winner),
        },
        away: {
          id: String(away.team.id ?? ''),
          name: String(away.team.displayName ?? away.team.name ?? 'Away'),
          shortName: String(away.team.shortDisplayName ?? away.team.displayName ?? 'Away'),
          abbreviation: String(away.team.abbreviation ?? 'AWY').slice(0, 4).toUpperCase(),
          logo: resolveTeamLogo(away.team),
          color: normalizeHex(away.team.color),
          score: state === 'pre' ? undefined : String(away.score ?? '0'),
          winner: Boolean(away.winner),
        },
      };

      // Pair boxscore team statistics
      const boxTeams: any[] = data?.boxscore?.teams ?? [];
      const homeBox = boxTeams.find((b) => String(b.team?.id) === match.home.id) ?? boxTeams[0];
      const awayBox = boxTeams.find((b) => String(b.team?.id) === match.away.id) ?? boxTeams[1];
      const homeStatsMap = new Map<string, { label: string; displayValue: string }>();
      const awayStatsMap = new Map<string, { label: string; displayValue: string }>();
      for (const s of homeBox?.statistics ?? []) {
        homeStatsMap.set(String(s.name), { label: String(s.label ?? s.name), displayValue: String(s.displayValue ?? '0') });
      }
      for (const s of awayBox?.statistics ?? []) {
        awayStatsMap.set(String(s.name), { label: String(s.label ?? s.name), displayValue: String(s.displayValue ?? '0') });
      }

      const priorityStats = [
        'possessionPct',
        'totalShots',
        'shotsOnTarget',
        'wonCorners',
        'saves',
        'offsides',
        'foulsCommitted',
        'yellowCards',
        'redCards',
      ];
      const statKeys = [
        ...priorityStats.filter((k) => homeStatsMap.has(k) || awayStatsMap.has(k)),
        ...Array.from(homeStatsMap.keys()).filter((k) => !priorityStats.includes(k)),
      ];

      const stats: RealMatchStatRow[] = statKeys.slice(0, 12).map((key) => {
        const hv = homeStatsMap.get(key)?.displayValue ?? '0';
        const av = awayStatsMap.get(key)?.displayValue ?? '0';
        return {
          name: key,
          label: homeStatsMap.get(key)?.label ?? awayStatsMap.get(key)?.label ?? key,
          homeValue: hv,
          awayValue: av,
          homeNumeric: parseFloat(hv.replace(/[^0-9.]/g, '')) || 0,
          awayNumeric: parseFloat(av.replace(/[^0-9.]/g, '')) || 0,
        };
      });

      const events: RealMatchTimelineEvent[] = (data?.keyEvents ?? []).map((ev: any, idx: number) => {
        const teamId = String(ev.team?.id ?? '');
        const side: RealMatchTimelineEvent['side'] =
          teamId && teamId === match.home.id
            ? 'home'
            : teamId && teamId === match.away.id
              ? 'away'
              : 'neutral';
        const typeText = String(ev.type?.text ?? 'Event');
        const lower = typeText.toLowerCase();
        return {
          id: String(ev.id ?? `ke-${idx}`),
          clock: String(ev.clock?.displayValue ?? ''),
          type: typeText,
          isGoal: Boolean(ev.scoringPlay) || lower.includes('goal'),
          isCard: Boolean(ev.yellowCard || ev.redCard) || lower.includes('card'),
          teamId,
          teamName: String(ev.team?.displayName ?? ''),
          side,
          text: String(ev.text ?? typeText),
          players: (ev.participants ?? [])
            .map((p: any) => p.athlete?.displayName)
            .filter(Boolean)
            .map(String),
        };
      });

      const rawRosters: any[] = data?.rosters ?? [];
      const homeRosterObj = rawRosters.find((r) => String(r.team?.id) === match.home.id) ?? rawRosters[0];
      const awayRosterObj = rawRosters.find((r) => String(r.team?.id) === match.away.id) ?? rawRosters[1];

      const mapLineup = (rosterObj: any): RealLineupEntry[] =>
        (rosterObj?.roster ?? []).map((p: any) => ({
          id: String(p.athlete?.id ?? ''),
          name: String(p.athlete?.displayName ?? p.athlete?.shortName ?? 'Player'),
          jersey: String(p.jersey ?? '—'),
          position: String(p.position?.abbreviation ?? ''),
          starter: Boolean(p.starter),
          subbedIn: Boolean(p.subbedIn),
          subbedOut: Boolean(p.subbedOut),
        }));

      const commentary = (data?.commentary ?? []).slice(0, 30).map((c: any) => ({
        clock: String(c.time?.displayValue ?? ''),
        text: String(c.text ?? ''),
      }));

      const detail: RealMatchDetailResponse = {
        match,
        attendance: typeof data?.gameInfo?.attendance === 'number' ? data.gameInfo.attendance : undefined,
        referee: data?.gameInfo?.officials?.[0]?.fullName
          ? String(data.gameInfo.officials[0].fullName)
          : undefined,
        stats,
        events,
        homeFormation: String(homeRosterObj?.formation ?? ''),
        awayFormation: String(awayRosterObj?.formation ?? ''),
        homeLineup: mapLineup(homeRosterObj),
        awayLineup: mapLineup(awayRosterObj),
        commentary,
      };

      await this.cache.set(cacheKey, detail, state === 'in' ? 20 : 300);
      return detail;
    } catch {
      return null;
    }
  }

  /**
   * Fetch real live soccer news (supports filtering by league slug, or top global soccer feed).
   */
  async getNews(leagueSlug = 'eng.1'): Promise<RealNewsArticle[]> {
    const targetSlug = GLOBAL_LEAGUE_MAP.has(leagueSlug) ? leagueSlug : 'eng.1';
    const cacheKey = `v3:news:${targetSlug}`;
    const cached = await this.cache.get<RealNewsArticle[]>(cacheKey);
    if (cached) return cached;

    try {
      const slugsToFetch =
        leagueSlug === 'all' ? ['eng.1', 'usa.1', 'uefa.champions', 'esp.1'] : [targetSlug];

      const settled = await Promise.allSettled(
        slugsToFetch.map(async (slug) => {
          const res = await axios.get(`${ESPN_SITE_BASE}/${slug}/news`, {
            timeout: 4000,
            headers: HTTP_HEADERS,
          });
          const articles: any[] = res.data?.articles ?? [];
          return articles.map(
            (a, idx): RealNewsArticle => ({
              id: String(a.dataSourceIdentifier ?? a.id ?? `${slug}-${idx}`),
              headline: String(a.headline ?? ''),
              description: String(a.description ?? ''),
              publishedIso: String(a.published ?? new Date().toISOString()),
              imageUrl: a.images?.[0]?.url ? String(a.images[0].url) : undefined,
              linkUrl: String(a.links?.web?.href ?? 'https://www.espn.com/soccer/'),
              source: String(a.byline ?? 'ESPN FC'),
              leagueSlug: slug,
            }),
          );
        }),
      );

      const dedup = new Map<string, RealNewsArticle>();
      for (const r of settled) {
        if (r.status !== 'fulfilled') continue;
        for (const item of r.value) {
          if (item.headline && !dedup.has(item.headline)) {
            dedup.set(item.headline, item);
          }
        }
      }

      const list = Array.from(dedup.values())
        .sort((a, b) => b.publishedIso.localeCompare(a.publishedIso))
        .slice(0, 12);

      if (list.length > 0) {
        await this.cache.set(cacheKey, list, 300);
      }
      return list;
    } catch {
      return [];
    }
  }

  /**
   * Global search across all 16 leagues, real teams across top leagues (incl. all 30 MLS clubs), and real players.
   */
  async search(query: string): Promise<RealSearchResponse> {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      return { query, leagues: [], teams: [], players: [] };
    }

    const leagues = GLOBAL_LEAGUES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.country.toLowerCase().includes(q) ||
        l.slug.toLowerCase().includes(q),
    ).map((l) => ({
      slug: l.slug,
      name: l.name,
      country: l.country,
      logoLight: l.logoLight,
      logoDark: l.logoDark,
    }));

    // Load real teams across Top 10 leagues (cached for 30 min -> instant after first search!)
    const topSlugs = GLOBAL_LEAGUES.filter((l) => l.tier === 'top' && l.slug !== 'fifa.world').map(
      (l) => l.slug,
    );
    const teamBatches = await Promise.all(topSlugs.map((slug) => this.getLeagueTeams(slug)));
    const allTeams = teamBatches.flat();

    // Deduplicate clubs that appear in both domestic & UEFA competitions (prefer domestic league entry)
    const seenTeam = new Set<string>();
    const teams: RealClubSummary[] = [];
    for (const t of allTeams) {
      if (
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.abbreviation.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q)
      ) {
        if (!seenTeam.has(t.id)) {
          seenTeam.add(t.id);
          teams.push(t);
        }
      }
    }

    // If the user searches for a player before visiting any team pages, warm rosters for matching clubs or flagship MLS/EPL clubs
    if (this.playerIndex.size === 0) {
      await Promise.allSettled([
        this.getTeamDetail('usa.1', '20232'), // Inter Miami CF (Messi, etc.)
        this.getTeamDetail('usa.1', '18966'), // LAFC
        this.getTeamDetail('eng.1', '359'),   // Arsenal
        this.getTeamDetail('eng.1', '382'),   // Man City
        this.getTeamDetail('eng.1', '364'),   // Liverpool
        this.getTeamDetail('esp.1', '86'),    // Real Madrid
        this.getTeamDetail('esp.1', '83'),    // Barcelona
      ]);
    } else if (teams.length > 0 && teams.length <= 3) {
      // Also warm the roster of directly matched clubs so their players appear right away!
      await Promise.allSettled(
        teams.slice(0, 2).map((t) => this.getTeamDetail(t.leagueSlug, t.id)),
      );
    }

    const players: RealRosterPlayer[] = [];
    for (const p of this.playerIndex.values()) {
      if (
        p.fullName.toLowerCase().includes(q) ||
        p.teamName.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
      ) {
        players.push(p);
      }
    }

    return {
      query,
      leagues: leagues.slice(0, 8),
      teams: teams.slice(0, 16),
      players: players.slice(0, 20),
    };
  }

  /**
   * Fetch structured Knockout Bracket rounds (Round of 32/16, Quarterfinals, Semifinals, Final)
   * using ESPN's competition calendar + scoreboard dates, pairing 2-legged ties with aggregate scores.
   */
  async getKnockoutBracket(
    leagueSlug: string,
    requestedSeason?: number,
  ): Promise<RealKnockoutBracketResponse | null> {
    const league = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    if (!league) return null;

    const season = requestedSeason ?? league.availableSeasons[0] ?? 2025;
    const cacheKey = `v3:knockout:${league.slug}:${season}`;
    const cached = await this.cache.get<RealKnockoutBracketResponse>(cacheKey);
    if (cached) return cached;

    // Pick a representative probe date inside the requested season so ESPN returns that season's calendar
    const probeDate =
      league.slug === 'fifa.world'
        ? `${season}0719`
        : league.slug === 'usa.1' || league.slug === 'bra.1'
          ? `${season}1120`
          : `${season + 1}0520`;

    let calendarEntries: Array<{
      label?: string;
      detail?: string;
      value?: string;
      startDate?: string;
      endDate?: string;
    }> = [];
    let seasonDisplay = String(season);

    try {
      const calRes = await axios.get(`${ESPN_SITE_BASE}/${league.slug}/scoreboard?dates=${probeDate}`, {
        timeout: 4500,
        headers: HTTP_HEADERS,
      });
      const leagueMeta = calRes.data?.leagues?.[0];
      seasonDisplay = String(leagueMeta?.season?.displayName ?? season);
      calendarEntries = leagueMeta?.calendar?.[0]?.entries ?? [];
    } catch {
      return null;
    }

    const knockoutEntries = calendarEntries.filter((e) => {
      const lbl = (e.label ?? '').toLowerCase();
      return (
        lbl.includes('playoff') ||
        lbl.includes('round of') ||
        lbl.includes('rd of') ||
        lbl.includes('quarterfinal') ||
        lbl.includes('semifinal') ||
        lbl.includes('3rd-place') ||
        lbl.includes('final')
      );
    });

    const parseYmdRangeFromEntry = (entry: {
      detail?: string;
      startDate?: string;
      endDate?: string;
    }): string[] => {
      const dates: string[] = [];
      const startIso = entry.startDate ? new Date(entry.startDate) : null;
      const endIso = entry.endDate ? new Date(entry.endDate) : null;
      const baseYear =
        endIso && !Number.isNaN(endIso.getTime())
          ? endIso.getUTCFullYear()
          : startIso && !Number.isNaN(startIso.getTime())
            ? startIso.getUTCFullYear()
            : season + 1;

      const MONTHS: Record<string, number> = {
        jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
        jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
      };

      // Fast path: parse ESPN's "Apr 8-16" or "Apr 29-May 7" or "May 31"
      const detail = (entry.detail ?? '').trim();
      const rangeMatch = detail.match(
        /^([A-Za-z]{3})\s+(\d{1,2})(?:\s*-\s*(?:([A-Za-z]{3})\s+)?(\d{1,2}))?$/,
      );
      if (rangeMatch) {
        const m1 = MONTHS[rangeMatch[1].toLowerCase()];
        const d1 = Number(rangeMatch[2]);
        const m2 = rangeMatch[3] ? MONTHS[rangeMatch[3].toLowerCase()] : m1;
        const d2 = rangeMatch[4] ? Number(rangeMatch[4]) : d1;
        if (m1 !== undefined && m2 !== undefined) {
          const y1 = m1 > 7 && baseYear > season ? season : baseYear;
          const y2 = m2 < m1 ? y1 + 1 : y1;
          const cur = new Date(Date.UTC(y1, m1, d1));
          const stop = new Date(Date.UTC(y2, m2, d2));
          for (let i = 0; i < 20 && cur <= stop; i += 1) {
            const y = cur.getUTCFullYear();
            const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
            const d = String(cur.getUTCDate()).padStart(2, '0');
            dates.push(`${y}${m}${d}`);
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
          return dates;
        }
      }

      if (startIso && endIso && !Number.isNaN(startIso.getTime()) && !Number.isNaN(endIso.getTime())) {
        const cur = new Date(startIso.getTime());
        for (let i = 0; i < 18 && cur <= endIso; i += 1) {
          const y = cur.getUTCFullYear();
          const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
          const d = String(cur.getUTCDate()).padStart(2, '0');
          dates.push(`${y}${m}${d}`);
          cur.setUTCDate(cur.getUTCDate() + 1);
        }
      }
      return dates;
    };

    // Keep up to the final 5 knockout rounds so latency stays crisp
    const targetEntries = knockoutEntries.slice(-5);
    const rounds: KnockoutRound[] = [];

    for (const entry of targetEntries) {
      const ymds = parseYmdRangeFromEntry(entry);
      const dayMatches = await Promise.allSettled(
        ymds.map((ymd) =>
          axios.get(`${ESPN_SITE_BASE}/${league.slug}/scoreboard?dates=${ymd}`, {
            timeout: 4000,
            headers: HTTP_HEADERS,
          }),
        ),
      );

      const seenEvents = new Set<string>();
      const roundMatches: RealMatchSummaryCard[] = [];
      for (const res of dayMatches) {
        if (res.status !== 'fulfilled') continue;
        const events: any[] = res.value.data?.events ?? [];
        for (const ev of events) {
          const card = this.mapScoreboardEvent(ev, league);
          if (card && !seenEvents.has(card.id)) {
            seenEvents.add(card.id);
            roundMatches.push(card);
          }
        }
      }

      roundMatches.sort((a, b) => a.dateIso.localeCompare(b.dateIso));

      // Pair 2-legged ties by unordered team ID pair
      const tieMap = new Map<string, RealMatchSummaryCard[]>();
      for (const m of roundMatches) {
        const pairKey = [m.home.id, m.away.id].sort().join(':');
        const list = tieMap.get(pairKey) ?? [];
        list.push(m);
        tieMap.set(pairKey, list);
      }

      const ties: KnockoutTie[] = [];
      for (const [pairKey, legs] of tieMap.entries()) {
        const first = legs[0];
        const teamA = first.home;
        const teamB = first.away;

        let aggA = 0;
        let aggB = 0;
        let anyPlayed = false;
        for (const leg of legs) {
          if (leg.state === 'pre') continue;
          anyPlayed = true;
          if (leg.home.id === teamA.id) {
            aggA += Number(leg.home.score ?? 0);
            aggB += Number(leg.away.score ?? 0);
          } else {
            aggA += Number(leg.away.score ?? 0);
            aggB += Number(leg.home.score ?? 0);
          }
        }

        const lastLeg = legs[legs.length - 1];
        let winnerA = false;
        let winnerB = false;
        if (legs.length === 1) {
          winnerA = Boolean(first.home.winner);
          winnerB = Boolean(first.away.winner);
        } else if (lastLeg.state === 'post') {
          if (aggA !== aggB) {
            winnerA = aggA > aggB;
            winnerB = aggB > aggA;
          } else {
            // Tie settled on penalties in the return leg
            const lastWinnerId = lastLeg.home.winner
              ? lastLeg.home.id
              : lastLeg.away.winner
                ? lastLeg.away.id
                : '';
            winnerA = lastWinnerId === teamA.id;
            winnerB = lastWinnerId === teamB.id;
          }
        }

        const statusText =
          legs.length > 1
            ? anyPlayed
              ? `Agg ${aggA}-${aggB}`
              : '2 Legs'
            : first.state === 'pre'
              ? first.statusDetail
              : first.statusDetail || 'FT';

        ties.push({
          id: `${entry.value ?? entry.label}-${pairKey}`,
          roundLabel: String(entry.label ?? 'Knockout'),
          teamA: {
            id: teamA.id,
            name: teamA.name,
            shortName: teamA.shortName,
            abbreviation: teamA.abbreviation,
            logo: teamA.logo,
            score: anyPlayed ? String(aggA) : undefined,
            aggregateScore: anyPlayed ? aggA : undefined,
            winner: winnerA,
          },
          teamB: {
            id: teamB.id,
            name: teamB.name,
            shortName: teamB.shortName,
            abbreviation: teamB.abbreviation,
            logo: teamB.logo,
            score: anyPlayed ? String(aggB) : undefined,
            aggregateScore: anyPlayed ? aggB : undefined,
            winner: winnerB,
          },
          legs,
          statusText,
          primaryEventId: lastLeg.id,
        });
      }

      if (ties.length > 0) {
        rounds.push({
          label: String(entry.label ?? 'Knockout'),
          detail: String(entry.detail ?? ''),
          value: String(entry.value ?? entry.label ?? ''),
          ties,
        });
      }
    }

    const result: RealKnockoutBracketResponse = {
      leagueSlug: league.slug,
      leagueName: league.name,
      season,
      seasonDisplay,
      availableSeasons: league.availableSeasons,
      rounds,
    };
    await this.cache.set(cacheKey, result, rounds.length > 0 ? 1800 : 120);
    return result;
  }

  /**
   * Fetch a dedicated real Player Profile (bio, photo, club info, real career/league stats, and recent club matches).
   */
  async getPlayerDetail(
    leagueSlug: string,
    teamId: string,
    playerId: string,
    photos?: PlayerPhotoService,
  ): Promise<RealPlayerDetailResponse | null> {
    const cacheKey = `v3:player:${leagueSlug}:${teamId}:${playerId}`;
    const cached = await this.cache.get<RealPlayerDetailResponse>(cacheKey);
    if (cached) return cached;

    const [teamDetail, coreStatsRes, coreAthleteRes] = await Promise.allSettled([
      this.getTeamDetail(leagueSlug, teamId),
      axios.get(
        `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${encodeURIComponent(leagueSlug)}/athletes/${encodeURIComponent(playerId)}/statistics`,
        { timeout: 4000, headers: HTTP_HEADERS },
      ),
      axios.get(
        `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${encodeURIComponent(leagueSlug)}/athletes/${encodeURIComponent(playerId)}`,
        { timeout: 4000, headers: HTTP_HEADERS },
      ),
    ]);

    const team = teamDetail.status === 'fulfilled' ? teamDetail.value : null;
    const coreAthlete =
      coreAthleteRes.status === 'fulfilled' ? (coreAthleteRes.value.data as Record<string, any>) : null;

    let player = team?.roster.find((p) => p.id === playerId) ?? this.playerIndex.get(playerId);

    if (!player && coreAthlete) {
      const posName = String(
        coreAthlete.position?.displayName ?? coreAthlete.position?.name ?? 'Midfielder',
      );
      player = {
        id: String(coreAthlete.id ?? playerId),
        fullName: String(coreAthlete.fullName ?? coreAthlete.displayName ?? 'Player'),
        shortName: String(coreAthlete.shortName ?? coreAthlete.displayName ?? 'Player'),
        jersey: String(coreAthlete.jersey ?? '—'),
        position: String(coreAthlete.position?.abbreviation ?? posName.slice(0, 3).toUpperCase()),
        positionGroup: toPositionGroup(coreAthlete.position?.abbreviation ?? posName),
        age: typeof coreAthlete.age === 'number' ? coreAthlete.age : null,
        height: String(coreAthlete.displayHeight ?? '—'),
        weight: String(coreAthlete.displayWeight ?? '—'),
        nationality: String(coreAthlete.citizenship ?? coreAthlete.birthPlace?.country ?? ''),
        flagUrl: coreAthlete.flag?.href ? String(coreAthlete.flag.href) : undefined,
        headshot: coreAthlete.headshot?.href ? String(coreAthlete.headshot.href) : undefined,
        teamId: team?.club.id ?? teamId,
        teamName: team?.club.name ?? 'Club',
        teamLogo: team?.club.logo ?? resolveTeamLogo(null, teamId),
        leagueSlug,
        appearances: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
      };
    }

    if (!player) return null;

    // Parse real ESPN core statistics
    const statValues = new Map<string, number>();
    if (coreStatsRes.status === 'fulfilled') {
      const cats: any[] = coreStatsRes.value.data?.splits?.categories ?? [];
      for (const cat of cats) {
        for (const st of cat.stats ?? []) {
          if (typeof st?.name === 'string' && typeof st?.value === 'number' && Number.isFinite(st.value)) {
            statValues.set(st.name, st.value);
          }
        }
      }
    }

    const getNum = (...names: string[]): number => {
      for (const n of names) {
        const v = statValues.get(n);
        if (typeof v === 'number') return Math.round(v);
      }
      return 0;
    };

    const rawPassPct = statValues.get('passPct') ?? 0;
    const stats: RealPlayerStatsSummary = {
      appearances: getNum('appearances', 'gamesPlayed') || player.appearances,
      goals: getNum('totalGoals', 'goals') || player.goals,
      assists: getNum('goalAssists', 'assists') || player.assists,
      yellowCards: getNum('yellowCards') || player.yellowCards,
      redCards: getNum('redCards') || player.redCards,
      shots: getNum('totalShots', 'shots'),
      shotsOnTarget: getNum('shotsOnTarget'),
      accuratePasses: getNum('accuratePasses'),
      passAccuracyPct: rawPassPct > 0 && rawPassPct <= 1 ? Math.round(rawPassPct * 100) : Math.round(rawPassPct),
      tackles: getNum('totalTackles', 'effectiveTackles'),
      interceptions: getNum('interceptions'),
      saves: getNum('saves'),
    };

    let headshot = player.headshot;
    if (!headshot && photos) {
      headshot = (await photos.getPhoto({ id: player.id, name: player.fullName, age: player.age })) ?? undefined;
    }

    const enrichedPlayer: RealRosterPlayer = {
      ...player,
      headshot,
      appearances: stats.appearances,
      goals: stats.goals,
      assists: stats.assists,
      yellowCards: stats.yellowCards,
      redCards: stats.redCards,
    };

    const club: RealClubSummary = team?.club ?? {
      id: player.teamId,
      leagueSlug,
      leagueName: GLOBAL_LEAGUE_MAP.get(leagueSlug)?.name ?? leagueSlug,
      name: player.teamName,
      shortName: player.teamName,
      abbreviation: player.teamName.slice(0, 3).toUpperCase(),
      logo: player.teamLogo || resolveTeamLogo(null, player.teamId),
      color: '#262626',
      location: '',
    };

    const schedule = team?.schedule ?? [];
    const recentMatches = [
      ...schedule.filter((m) => m.state === 'post').slice(-5).reverse(),
      ...schedule.filter((m) => m.state !== 'post').slice(0, 5),
    ];

    const result: RealPlayerDetailResponse = {
      player: enrichedPlayer,
      club,
      stats,
      recentMatches,
    };
    await this.cache.set(cacheKey, result, 600);
    return result;
  }

  /**
   * Fetch League Player Stats leaders (Goals, Assists, Shots on Target, Passes, Saves, Cards).
   */
  async getLeaguePlayerStats(
    leagueSlug: string,
    season?: number,
  ): Promise<RealLeaguePlayerStatsResponse> {
    const config = GLOBAL_LEAGUE_MAP.get(leagueSlug);
    const availableSeasons = config?.availableSeasons ?? [2025, 2024, 2023];
    const requestedSeason = season ?? availableSeasons[0] ?? 2025;

    const cacheKey = `v3:league-player-stats:${leagueSlug}:${requestedSeason}`;
    const cached = await this.cache.get<RealLeaguePlayerStatsResponse>(cacheKey);
    if (cached) return cached;

    const WANT_CATEGORIES: Array<{ keys: string[]; displayName: string }> = [
      { keys: ['goalsLeaders', 'goals'], displayName: 'Top Scorers' },
      { keys: ['assistsLeaders', 'assists'], displayName: 'Top Assists' },
      { keys: ['shotsOnTarget'], displayName: 'Shots on Target' },
      { keys: ['accuratePasses'], displayName: 'Accurate Passes' },
      { keys: ['saves'], displayName: 'Goalkeeper Saves' },
      { keys: ['yellowCards'], displayName: 'Yellow Cards' },
      { keys: ['redCards'], displayName: 'Red Cards' },
    ];

    interface RawLeaderItem {
      displayValue?: string;
      shortDisplayValue?: string;
      value?: number;
      athlete?: { $ref?: string };
      team?: { $ref?: string };
    }
    interface RawLeaderCategory {
      name?: string;
      displayName?: string;
      leaders?: RawLeaderItem[];
    }

    let usedSeason = requestedSeason;
    let rawCategories: RawLeaderCategory[] = [];

    for (const candidateSeason of [requestedSeason, requestedSeason - 1]) {
      try {
        const res = await axios.get<{ categories?: RawLeaderCategory[] }>(
          `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${encodeURIComponent(leagueSlug)}/seasons/${candidateSeason}/types/1/leaders?limit=8`,
          { timeout: 10000, headers: HTTP_HEADERS },
        );
        if (Array.isArray(res.data?.categories) && res.data.categories.length > 0) {
          usedSeason = candidateSeason;
          rawCategories = res.data.categories;
          break;
        }
      } catch {
        // try previous season
      }
    }

    const pickedCategories: Array<{ name: string; displayName: string; items: RawLeaderItem[] }> = [];
    for (const want of WANT_CATEGORIES) {
      const found = rawCategories.find(
        (c) => c.name && want.keys.includes(c.name) && (c.leaders?.length ?? 0) > 0,
      );
      if (found?.leaders?.length) {
        pickedCategories.push({
          name: want.keys[0],
          displayName: want.displayName,
          items: found.leaders.slice(0, 8),
        });
      }
    }

    const athleteUrls = new Set<string>();
    const teamUrls = new Set<string>();
    for (const cat of pickedCategories) {
      for (const item of cat.items) {
        if (item.athlete?.$ref) athleteUrls.add(item.athlete.$ref.replace(/^http:\/\//, 'https://'));
        if (item.team?.$ref) teamUrls.add(item.team.$ref.replace(/^http:\/\//, 'https://'));
      }
    }

    const athleteMap = new Map<string, { id: string; name: string; headshot?: string }>();
    const teamMap = new Map<string, { id: string; name: string; logo: string }>();

    await Promise.all([
      Promise.allSettled(
        Array.from(athleteUrls).map(async (url) => {
          const res = await axios.get<{
            id?: string;
            displayName?: string;
            fullName?: string;
            headshot?: { href?: string };
          }>(url, { timeout: 6000, headers: HTTP_HEADERS });
          const id = String(res.data?.id ?? '');
          if (id) {
            athleteMap.set(url, {
              id,
              name: res.data.displayName || res.data.fullName || 'Unknown Player',
              headshot: res.data.headshot?.href,
            });
          }
        }),
      ),
      Promise.allSettled(
        Array.from(teamUrls).map(async (url) => {
          const res = await axios.get<{
            id?: string;
            displayName?: string;
            shortDisplayName?: string;
            logos?: Array<{ href?: string }>;
          }>(url, { timeout: 6000, headers: HTTP_HEADERS });
          const id = String(res.data?.id ?? '');
          if (id) {
            teamMap.set(url, {
              id,
              name: res.data.shortDisplayName || res.data.displayName || 'Club',
              logo: resolveTeamLogo(res.data.logos?.[0]?.href, id),
            });
          }
        }),
      ),
    ]);

    const extractIdFromRef = (ref?: string): string => {
      if (!ref) return '';
      const m = ref.match(/\/(\d+)(?:\?|$)/);
      return m ? m[1] : '';
    };

    const categories: RealLeagueStatCategory[] = pickedCategories.map((cat) => {
      const players: RealLeagueLeaderPlayer[] = cat.items.map((item, idx) => {
        const aUrl = item.athlete?.$ref?.replace(/^http:\/\//, 'https://') ?? '';
        const tUrl = item.team?.$ref?.replace(/^http:\/\//, 'https://') ?? '';
        const aInfo = athleteMap.get(aUrl);
        const tInfo = teamMap.get(tUrl);
        const playerId = aInfo?.id || extractIdFromRef(aUrl);
        const teamId = tInfo?.id || extractIdFromRef(tUrl);
        const numericVal = Number(item.value ?? 0);
        return {
          rank: idx + 1,
          playerId,
          playerName: aInfo?.name ?? `Player #${playerId || idx + 1}`,
          headshot: aInfo?.headshot,
          teamId,
          teamName: tInfo?.name ?? 'Club',
          teamLogo: tInfo?.logo || (teamId ? resolveTeamLogo(null, teamId) : ''),
          value: Number.isFinite(numericVal) ? numericVal : 0,
          displayValue: String(
            item.shortDisplayValue && item.shortDisplayValue.length <= 24
              ? item.shortDisplayValue
              : (item.value ?? 0),
          ),
        };
      });
      return {
        name: cat.name,
        displayName: cat.displayName,
        players,
      };
    });

    const result: RealLeaguePlayerStatsResponse = {
      leagueSlug,
      leagueName: config?.name ?? leagueSlug,
      season: usedSeason,
      seasonDisplay: ['usa.1', 'fifa.world', 'bra.1'].includes(leagueSlug)
        ? String(usedSeason)
        : `${usedSeason}/${String(usedSeason + 1).slice(-2)}`,
      availableSeasons,
      categories,
    };

    await this.cache.set(cacheKey, result, 600);
    return result;
  }
}
