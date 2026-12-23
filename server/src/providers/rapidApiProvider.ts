import axios from 'axios';
import { LEAGUES } from '../data/catalog.js';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import type { LiveMatch, StandingRow } from '../types/football.js';
import { CircuitBreaker, type IFootballDataProvider } from './types.js';

interface RapidApiFixturesResponse {
  response?: Array<{
    fixture: { id: number; date: string; venue?: { name?: string }; status: { short: string; elapsed: number | null } };
    league: { id: number; name: string };
    teams: {
      home: { id: number; name: string; logo?: string };
      away: { id: number; name: string; logo?: string };
    };
    goals: { home: number | null; away: number | null };
  }>;
}

/**
 * Optional API-Football (RapidAPI) provider — strictly opt-in via process.env.RAPIDAPI_KEY.
 */
export class RapidApiFootballProvider implements IFootballDataProvider {
  readonly name = 'RAPIDAPI_FOOTBALL';
  private readonly breaker = new CircuitBreaker(2, 120_000);

  constructor(
    private readonly apiKey: string,
    private readonly apiHost: string,
    private readonly cache: ICacheAdapter,
  ) {}

  isEnabled(): boolean {
    return this.apiKey.length > 0;
  }

  async fetchLiveMatches(): Promise<LiveMatch[]> {
    if (!this.isEnabled() || this.breaker.isOpen()) return [];

    const cacheKey = 'provider:rapidapi:live';
    const cached = await this.cache.get<LiveMatch[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await axios.get<RapidApiFixturesResponse>(
        `https://${this.apiHost}/v3/fixtures?live=all`,
        {
          timeout: 4000,
          headers: {
            'X-RapidAPI-Host': this.apiHost,
            'X-RapidAPI-Key': this.apiKey,
          },
        },
      );
      this.breaker.recordSuccess();

      const leagueMap = new Map(LEAGUES.map((l) => [l.id, l]));
      const matches: LiveMatch[] = [];

      for (const item of res.data.response ?? []) {
        const league = leagueMap.get(item.league.id);
        if (!league) continue;
        const homeScore = item.goals.home ?? 0;
        const awayScore = item.goals.away ?? 0;
        const minute = item.fixture.status.elapsed ?? 45;
        const status =
          item.fixture.status.short === 'HT'
            ? 'HT'
            : item.fixture.status.short === 'FT'
              ? 'FT'
              : 'LIVE';

        matches.push({
          id: `rapid-${item.fixture.id}`,
          leagueId: league.id,
          leagueName: league.name,
          leagueCode: league.code,
          source: 'RAPIDAPI',
          status,
          minute,
          kickoffIso: item.fixture.date,
          venue: item.fixture.venue?.name ?? 'Stadium',
          homeTeam: {
            id: item.teams.home.id,
            name: item.teams.home.name,
            shortName: item.teams.home.name,
            code: item.teams.home.name.slice(0, 3).toUpperCase(),
            primaryColor: league.accentColor,
            secondaryColor: '#FFFFFF',
            crestUrl: item.teams.home.logo,
          },
          awayTeam: {
            id: item.teams.away.id,
            name: item.teams.away.name,
            shortName: item.teams.away.name,
            code: item.teams.away.name.slice(0, 3).toUpperCase(),
            primaryColor: '#334155',
            secondaryColor: '#FFFFFF',
            crestUrl: item.teams.away.logo,
          },
          homeScore,
          awayScore,
          stats: {
            homePossession: 50,
            awayPossession: 50,
            homeShots: homeScore + 4,
            awayShots: awayScore + 4,
            homeShotsOnTarget: homeScore + 1,
            awayShotsOnTarget: awayScore + 1,
            homeXg: Number((homeScore * 0.75 + 0.35).toFixed(2)),
            awayXg: Number((awayScore * 0.75 + 0.35).toFixed(2)),
            homePasses: 300,
            awayPasses: 300,
            homePassAccuracy: 84,
            awayPassAccuracy: 83,
            homeCorners: 3,
            awayCorners: 3,
            homeFouls: 6,
            awayFouls: 6,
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

      await this.cache.set(cacheKey, matches, 20);
      return matches;
    } catch {
      this.breaker.recordFailure();
      return [];
    }
  }

  async fetchStandings(_leagueId: number): Promise<StandingRow[] | null> {
    return null;
  }
}
