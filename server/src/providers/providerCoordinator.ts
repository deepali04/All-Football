import type { DataMode, ServerEnv } from '../config/env.js';
import type { ICacheAdapter } from '../infrastructure/cache.js';
import type { IMatchEventStream } from '../streaming/eventStream.js';
import type { LiveMatch, StandingRow } from '../types/football.js';
import { EspnPublicProvider } from './espnProvider.js';
import { FootballDataOrgProvider } from './footballDataProvider.js';
import { RapidApiFootballProvider } from './rapidApiProvider.js';
import type { IFootballDataProvider } from './types.js';

/**
 * Coordinates multi-provider ingestion across free public APIs (ESPN, football-data.org, optional RapidAPI)
 * and publishes external updates through the same IMatchEventStream used by the 24-match simulator.
 */
export class ProviderCoordinator {
  private readonly espn: EspnPublicProvider;
  private readonly footballData: FootballDataOrgProvider;
  private readonly rapidApi: RapidApiFootballProvider;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastExternalMatchIds = new Set<string>();

  constructor(
    env: ServerEnv,
    cache: ICacheAdapter,
    private readonly eventStream: IMatchEventStream,
    private readonly getDataMode: () => DataMode,
  ) {
    this.espn = new EspnPublicProvider(cache);
    this.footballData = new FootballDataOrgProvider(env.footballDataApiKey, cache);
    this.rapidApi = new RapidApiFootballProvider(env.rapidApiKey, env.rapidApiHost, cache);
  }

  getActiveProviderNames(): string[] {
    const mode = this.getDataMode();
    const names: string[] = [];

    if (mode !== 'simulator') {
      if (this.espn.isEnabled()) names.push(this.espn.name);
      if (this.footballData.isEnabled()) names.push(this.footballData.name);
      if (this.rapidApi.isEnabled()) names.push(this.rapidApi.name);
    }
    if (mode === 'hybrid' || mode === 'simulator') {
      names.push('LIVE_SIMULATOR_24');
    }
    return names;
  }

  private getExternalProviders(): IFootballDataProvider[] {
    return [this.footballData, this.espn, this.rapidApi].filter((p) => p.isEnabled());
  }

  startPolling(intervalMs = 30_000): void {
    if (this.pollTimer) return;
    // Initial non-blocking sync when not in pure offline simulator mode
    if (this.getDataMode() !== 'simulator') {
      void this.syncExternalMatches();
    }
    this.pollTimer = setInterval(() => {
      if (this.getDataMode() !== 'simulator') {
        void this.syncExternalMatches();
      }
    }, intervalMs);
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async syncExternalMatches(): Promise<LiveMatch[]> {
    if (this.getDataMode() === 'simulator') return [];

    const fetched: LiveMatch[] = [];
    for (const provider of this.getExternalProviders()) {
      const batch = await provider.fetchLiveMatches();
      if (batch.length > 0) {
        fetched.push(...batch);
        // Prefer first responsive live provider to avoid duplicate fixtures across providers
        break;
      }
    }

    this.lastExternalMatchIds = new Set(fetched.map((m) => m.id));

    for (const match of fetched) {
      const emittedAtMs = Date.now();
      match.updatedAtMs = emittedAtMs;
      await this.eventStream.publish({
        eventId: `ext_${match.id}_${emittedAtMs}`,
        match,
        emittedAtMs,
      });
    }
    return fetched;
  }

  getExternalMatchCount(): number {
    return this.lastExternalMatchIds.size;
  }

  async fetchExternalStandings(leagueId: number): Promise<StandingRow[] | null> {
    if (this.getDataMode() === 'simulator') return null;

    if (this.footballData.isEnabled()) {
      const rows = await this.footballData.fetchStandings(leagueId);
      if (rows && rows.length > 0) return rows;
    }

    if (this.espn.isEnabled()) {
      const espnRows = await this.espn.fetchStandings(leagueId);
      if (espnRows && espnRows.length > 0) return espnRows;
    }
    return null;
  }
}
