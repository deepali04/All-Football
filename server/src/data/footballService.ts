import type { DataMode } from '../config/env.js';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import type { TypedPubSub } from '../infrastructure/pubsub.js';
import type { IUserRepository } from '../infrastructure/userRepository.js';
import type {
  League,
  LeaderboardEntry,
  LiveMatch,
  MatchEvent,
  MatchStatus,
  MatchUpdateEnvelope,
  PlayerProfile,
  SquadPlayer,
  StandingRow,
  StreamMetrics,
  TeamDetail,
} from '../types/football.js';
import {
  buildLeaderboard,
  buildStandingsForLeague,
  createInitialMatches,
  getSquadForTeam,
  LEAGUES,
  PLAYERS,
  TEAM_MAP,
  TEAMS,
} from './catalog.js';

export interface PubSubEvents {
  MATCH_UPDATED: MatchUpdateEnvelope;
  MATCH_EVENT: MatchEvent;
  METRICS_UPDATED: StreamMetrics;
}

export interface SearchResults {
  teams: TeamDetail[];
  players: PlayerProfile[];
  matches: LiveMatch[];
}

export class FootballService {
  private readonly matches = new Map<string, LiveMatch>();
  private dataMode: DataMode;
  private simulatorPaused = false;
  private simulatorSpeed = 1;
  private readonly startedAtMs = Date.now();

  constructor(
    private readonly cache: ICacheAdapter,
    private readonly users: IUserRepository,
    public readonly pubsub: TypedPubSub<PubSubEvents>,
    initialDataMode: DataMode,
  ) {
    this.dataMode = initialDataMode;
    for (const match of createInitialMatches()) {
      this.matches.set(match.id, match);
    }
  }

  getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.startedAtMs) / 1000);
  }

  getLeagues(): League[] {
    return LEAGUES;
  }

  getLeagueById(id: number): League | null {
    return LEAGUES.find((l) => l.id === id) ?? null;
  }

  getMatches(filter?: {
    leagueId?: number | null;
    status?: MatchStatus | null;
    search?: string | null;
  }): LiveMatch[] {
    let list = Array.from(this.matches.values());

    if (filter?.leagueId) {
      list = list.filter((m) => m.leagueId === filter.leagueId);
    }
    if (filter?.status) {
      list = list.filter((m) => m.status === filter.status);
    }
    if (filter?.search && filter.search.trim().length > 0) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.homeTeam.name.toLowerCase().includes(q) ||
          m.awayTeam.name.toLowerCase().includes(q) ||
          m.leagueName.toLowerCase().includes(q) ||
          m.venue.toLowerCase().includes(q),
      );
    }

    const statusOrder: Record<MatchStatus, number> = { LIVE: 0, HT: 1, SCHEDULED: 2, FT: 3 };
    return list.sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || b.minute - a.minute);
  }

  getMatchById(id: string): LiveMatch | null {
    return this.matches.get(id) ?? null;
  }

  upsertMatch(match: LiveMatch, latestEvent?: MatchEvent, brokerLatencyMs = 0): MatchUpdateEnvelope {
    this.matches.set(match.id, match);
    const envelope: MatchUpdateEnvelope = {
      eventId: latestEvent?.id ?? `tick_${match.id}_${Date.now()}`,
      match,
      latestEvent,
      emittedAtMs: latestEvent?.emittedAtMs ?? match.updatedAtMs,
      brokerLatencyMs,
    };
    this.pubsub.publish('MATCH_UPDATED', envelope);
    if (latestEvent) {
      this.pubsub.publish('MATCH_EVENT', latestEvent);
    }
    return envelope;
  }

  async getStandings(leagueId: number): Promise<StandingRow[]> {
    const cacheKey = `standings:${leagueId}`;
    const cached = await this.cache.get<StandingRow[]>(cacheKey);
    if (cached) return cached;

    const rows = buildStandingsForLeague(leagueId);
    await this.cache.set(cacheKey, rows, 300);
    return rows;
  }

  async getTopScorers(leagueId: number): Promise<LeaderboardEntry[]> {
    const cacheKey = `scorers:${leagueId}`;
    const cached = await this.cache.get<LeaderboardEntry[]>(cacheKey);
    if (cached) return cached;

    const rows = buildLeaderboard(leagueId, 'goals');
    await this.cache.set(cacheKey, rows, 300);
    return rows;
  }

  async getTopAssists(leagueId: number): Promise<LeaderboardEntry[]> {
    const cacheKey = `assists:${leagueId}`;
    const cached = await this.cache.get<LeaderboardEntry[]>(cacheKey);
    if (cached) return cached;

    const rows = buildLeaderboard(leagueId, 'assists');
    await this.cache.set(cacheKey, rows, 300);
    return rows;
  }

  getTeamById(id: number): TeamDetail | null {
    return TEAM_MAP.get(id) ?? null;
  }

  getTeamSquad(teamId: number): SquadPlayer[] {
    return getSquadForTeam(teamId);
  }

  getTeamFixtures(teamId: number): LiveMatch[] {
    return Array.from(this.matches.values()).filter(
      (m) => m.homeTeam.id === teamId || m.awayTeam.id === teamId,
    );
  }

  getPlayerById(id: number): PlayerProfile | null {
    return PLAYERS.find((p) => p.id === id) ?? null;
  }

  search(query: string): SearchResults {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { teams: [], players: [], matches: [] };
    }

    const teams = TEAMS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.leagueName.toLowerCase().includes(q),
    ).slice(0, 8);

    const players = PLAYERS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.teamName.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q),
    ).slice(0, 10);

    const matches = this.getMatches({ search: q }).slice(0, 10);

    return { teams, players, matches };
  }

  setDataMode(mode: DataMode): StreamMetrics {
    this.dataMode = mode;
    const metrics = this.getStreamMetrics();
    this.pubsub.publish('METRICS_UPDATED', metrics);
    return metrics;
  }

  setSimulatorConfig(paused?: boolean | null, speedMultiplier?: number | null): StreamMetrics {
    if (typeof paused === 'boolean') {
      this.simulatorPaused = paused;
    }
    if (typeof speedMultiplier === 'number' && Number.isFinite(speedMultiplier)) {
      this.simulatorSpeed = Math.max(0.5, Math.min(8, speedMultiplier));
    }
    const metrics = this.getStreamMetrics();
    this.pubsub.publish('METRICS_UPDATED', metrics);
    return metrics;
  }

  getStreamMetrics(): StreamMetrics {
    const all = Array.from(this.matches.values());
    const liveCount = all.filter((m) => m.status === 'LIVE' || m.status === 'HT').length;
    return {
      transport: 'IN_MEMORY',
      dataMode: this.dataMode,
      activeProviders: ['CATALOG_SEED'],
      activeMatches: all.length,
      liveMatches: liveCount,
      eventsPublished: 0,
      eventsConsumed: 0,
      eventsPerSec: 0,
      simulatorPaused: this.simulatorPaused,
      simulatorSpeed: this.simulatorSpeed,
      cacheBackend: this.cache.backend,
      persistenceBackend: this.users.backend,
      latency: {
        p50Ms: 0,
        p95Ms: 0,
        avgMs: 0,
        maxMs: 0,
        sampleCount: 0,
      },
      serverTimeMs: Date.now(),
    };
  }
}
