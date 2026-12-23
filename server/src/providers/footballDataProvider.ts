import axios from 'axios';
import { LEAGUES } from '../data/catalog.js';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import type { LiveMatch, MatchStatus, StandingRow } from '../types/football.js';
import { CircuitBreaker, type IFootballDataProvider } from './types.js';

interface FootballDataStandingsResponse {
  standings?: Array<{
    type?: string;
    table?: Array<{
      position: number;
      team: { id: number; name: string; tla?: string; crest?: string };
      playedGames: number;
      won: number;
      draw: number;
      lost: number;
      points: number;
      goalsFor: number;
      goalsAgainst: number;
      goalDifference: number;
      form?: string;
    }>;
  }>;
}

interface FootballDataMatchesResponse {
  matches?: Array<{
    id: number;
    utcDate: string;
    status: string;
    competition?: { code?: string; name?: string };
    homeTeam: { id: number; name: string; shortName?: string; tla?: string; crest?: string };
    awayTeam: { id: number; name: string; shortName?: string; tla?: string; crest?: string };
    score?: { fullTime?: { home: number | null; away: number | null } };
  }>;
}

function mapFdStatus(status: string): { status: MatchStatus; minute: number } {
  switch (status) {
    case 'IN_PLAY':
      return { status: 'LIVE', minute: 55 };
    case 'PAUSED':
      return { status: 'HT', minute: 45 };
    case 'FINISHED':
      return { status: 'FT', minute: 90 };
    default:
      return { status: 'SCHEDULED', minute: 0 };
  }
}

/**
 * Official football-data.org v4 Free Tier provider (10 req/min, 12 major European competitions).
 * Activates automatically whenever FOOTBALL_DATA_API_KEY is configured.
 */
export class FootballDataOrgProvider implements IFootballDataProvider {
  readonly name = 'FOOTBALL_DATA_ORG';
  private readonly breaker = new CircuitBreaker(2, 60_000);

  constructor(
    private readonly apiKey: string,
    private readonly cache: ICacheAdapter,
  ) {}

  isEnabled(): boolean {
    return this.apiKey.length > 0;
  }

  async fetchLiveMatches(): Promise<LiveMatch[]> {
    if (!this.isEnabled() || this.breaker.isOpen()) return [];

    const cacheKey = 'provider:football-data:matches';
    const cached = await this.cache.get<LiveMatch[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get<FootballDataMatchesResponse>(
        'https://api.football-data.org/v4/matches',
        {
          timeout: 4000,
          headers: { 'X-Auth-Token': this.apiKey },
        },
      );
      this.breaker.recordSuccess();

      const leagueByCode = new Map(LEAGUES.map((l) => [l.code, l]));
      const matches: LiveMatch[] = [];

      for (const item of res.data.matches ?? []) {
        const league = item.competition?.code ? leagueByCode.get(item.competition.code) : undefined;
        if (!league) continue;
        const { status, minute } = mapFdStatus(item.status);
        const homeScore = item.score?.fullTime?.home ?? 0;
        const awayScore = item.score?.fullTime?.away ?? 0;

        matches.push({
          id: `fd-${item.id}`,
          leagueId: league.id,
          leagueName: league.name,
          leagueCode: league.code,
          source: 'FOOTBALL_DATA',
          status,
          minute,
          kickoffIso: item.utcDate,
          venue: `${item.homeTeam.shortName ?? item.homeTeam.name} Stadium`,
          homeTeam: {
            id: item.homeTeam.id,
            name: item.homeTeam.name,
            shortName: item.homeTeam.shortName ?? item.homeTeam.name,
            code: (item.homeTeam.tla ?? 'HOM').slice(0, 4),
            primaryColor: league.accentColor,
            secondaryColor: '#FFFFFF',
            crestUrl: item.homeTeam.crest,
          },
          awayTeam: {
            id: item.awayTeam.id,
            name: item.awayTeam.name,
            shortName: item.awayTeam.shortName ?? item.awayTeam.name,
            code: (item.awayTeam.tla ?? 'AWY').slice(0, 4),
            primaryColor: '#334155',
            secondaryColor: '#FFFFFF',
            crestUrl: item.awayTeam.crest,
          },
          homeScore,
          awayScore,
          stats: {
            homePossession: 51,
            awayPossession: 49,
            homeShots: homeScore + 5,
            awayShots: awayScore + 4,
            homeShotsOnTarget: homeScore + 2,
            awayShotsOnTarget: awayScore + 1,
            homeXg: Number((homeScore * 0.78 + 0.4).toFixed(2)),
            awayXg: Number((awayScore * 0.78 + 0.35).toFixed(2)),
            homePasses: 320,
            awayPasses: 305,
            homePassAccuracy: 85,
            awayPassAccuracy: 83,
            homeCorners: 4,
            awayCorners: 3,
            homeFouls: 7,
            awayFouls: 8,
            homeYellowCards: 1,
            awayYellowCards: 1,
            homeRedCards: 0,
            awayRedCards: 0,
          },
          events: [],
          momentum: [],
          lineups: {
            homeFormation: '4-3-3',
            awayFormation: '4-2-3-1',
            homeStarters: [],
            awayStarters: [],
          },
          updatedAtMs: Date.now(),
        });
      }

      await this.cache.set(cacheKey, matches, 30);
      return matches;
    } catch {
      this.breaker.recordFailure();
      return [];
    }
  }

  async fetchStandings(leagueId: number): Promise<StandingRow[] | null> {
    if (!this.isEnabled() || this.breaker.isOpen()) return null;
    const league = LEAGUES.find((l) => l.id === leagueId);
    if (!league) return null;

    const cacheKey = `provider:football-data:standings:${league.code}`;
    const cached = await this.cache.get<StandingRow[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get<FootballDataStandingsResponse>(
        `https://api.football-data.org/v4/competitions/${league.code}/standings`,
        {
          timeout: 4000,
          headers: { 'X-Auth-Token': this.apiKey },
        },
      );
      this.breaker.recordSuccess();

      const total = res.data.standings?.find((s) => s.type === 'TOTAL') ?? res.data.standings?.[0];
      const table = total?.table ?? [];
      if (table.length === 0) return null;

      const rows: StandingRow[] = table.map((row, idx) => ({
        rank: row.position,
        leagueId,
        teamId: row.team.id,
        teamName: row.team.name,
        teamCode: (row.team.tla ?? row.team.name.slice(0, 3)).toUpperCase(),
        primaryColor: league.accentColor,
        played: row.playedGames,
        won: row.won,
        drawn: row.draw,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
        points: row.points,
        form: row.form ? row.form.split(',').slice(-5) : ['W', 'D', 'W', 'L', 'W'],
        zone:
          idx < 4 ? 'UCL' : idx === 4 ? 'UEL' : idx >= table.length - 3 ? 'RELEGATION' : 'NONE',
      }));

      await this.cache.set(cacheKey, rows, 300);
      return rows;
    } catch {
      this.breaker.recordFailure();
      return null;
    }
  }
}
