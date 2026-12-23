import type { DataMode } from '../config/env.js';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import type { TypedPubSub } from '../infrastructure/pubsub.js';
import type { IUserRepository } from '../infrastructure/userRepository.js';
import type { ProviderCoordinator } from '../providers/providerCoordinator.js';
import type { LiveMatchSimulator } from '../simulator/matchSimulator.js';
import type { IMatchEventStream } from '../streaming/eventStream.js';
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
  private readonly startedAtMs = Date.now();
  private simulator: LiveMatchSimulator | null = null;
  private providers: ProviderCoordinator | null = null;
  private eventStream: IMatchEventStream | null = null;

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

  attachStreamingRuntime(
    eventStream: IMatchEventStream,
    simulator: LiveMatchSimulator,
    providers: ProviderCoordinator,
  ): void {
    this.eventStream = eventStream;
    this.simulator = simulator;
    this.providers = providers;
  }

  getDataMode(): DataMode {
    return this.dataMode;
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

  getAllStoredMatches(): LiveMatch[] {
    return Array.from(this.matches.values());
  }

  getMatches(filter?: {
    leagueId?: number | null;
    status?: MatchStatus | null;
    search?: string | null;
  }): LiveMatch[] {
    let list = Array.from(this.matches.values());

    if (this.dataMode === 'simulator') {
      list = list.filter((m) => m.source === 'SIMULATOR');
    } else if (this.dataMode === 'live-api') {
      const externalOnly = list.filter((m) => m.source !== 'SIMULATOR');
      list = externalOnly;
    }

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
    const isVisibleInCurrentMode =
      this.dataMode === 'hybrid' ||
      (this.dataMode === 'simulator' && match.source === 'SIMULATOR') ||
      (this.dataMode === 'live-api' && match.source !== 'SIMULATOR');

    if (isVisibleInCurrentMode) {
      this.pubsub.publish('MATCH_UPDATED', envelope);
      if (latestEvent) {
        this.pubsub.publish('MATCH_EVENT', latestEvent);
      }
    }
    return envelope;
  }

  async getStandings(leagueId: number): Promise<StandingRow[]> {
    const cacheKey = `standings:${this.dataMode}:${leagueId}`;
    const cached = await this.cache.get<StandingRow[]>(cacheKey);
    if (cached) return cached;

    const externalRows = await this.providers?.fetchExternalStandings(leagueId);
    const rows = externalRows && externalRows.length > 0 ? externalRows : buildStandingsForLeague(leagueId);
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
    return this.getMatches().filter(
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
    if (mode !== 'simulator') {
      void this.providers?.syncExternalMatches();
    }
    const metrics = this.getStreamMetrics();
    this.pubsub.publish('METRICS_UPDATED', metrics);
    return metrics;
  }

  setSimulatorConfig(paused?: boolean | null, speedMultiplier?: number | null): StreamMetrics {
    this.simulator?.setConfig(paused, speedMultiplier);
    const metrics = this.getStreamMetrics();
    this.pubsub.publish('METRICS_UPDATED', metrics);
    return metrics;
  }

  async triggerDemoGoal(matchId?: string | null): Promise<LiveMatch | null> {
    if (!this.simulator) return null;
    return this.simulator.triggerGoal(matchId ?? undefined);
  }

  async syncExternalProviders(): Promise<number> {
    if (!this.providers) return 0;
    const list = await this.providers.syncExternalMatches();
    return list.length;
  }

  getStreamMetrics(): StreamMetrics {
    const visible = this.getMatches();
    const liveCount = visible.filter((m) => m.status === 'LIVE' || m.status === 'HT').length;
    const streamStats = this.eventStream?.getStats() ?? {
      transport: 'IN_MEMORY' as const,
      eventsPublished: 0,
      eventsConsumed: 0,
      eventsPerSec: 0,
      latency: { p50Ms: 0, p95Ms: 0, avgMs: 0, maxMs: 0, sampleCount: 0 },
    };

    return {
      transport: streamStats.transport,
      dataMode: this.dataMode,
      activeProviders: this.providers?.getActiveProviderNames() ?? ['CATALOG_SEED'],
      activeMatches: visible.length,
      liveMatches: liveCount,
      eventsPublished: streamStats.eventsPublished,
      eventsConsumed: streamStats.eventsConsumed,
      eventsPerSec: streamStats.eventsPerSec,
      simulatorPaused: this.simulator?.isPaused() ?? false,
      simulatorSpeed: this.simulator?.getSpeed() ?? 1,
      cacheBackend: this.cache.backend,
      persistenceBackend: this.users.backend,
      latency: streamStats.latency,
      serverTimeMs: Date.now(),
    };
  }
}
