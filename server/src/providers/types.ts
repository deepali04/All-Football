import type { LiveMatch, StandingRow } from '../types/football.js';

export interface IFootballDataProvider {
  readonly name: string;
  isEnabled(): boolean;
  fetchLiveMatches(): Promise<LiveMatch[]>;
  fetchStandings(leagueId: number): Promise<StandingRow[] | null>;
}

/**
 * Simple circuit breaker protecting upstream free APIs from repeated timeouts or 429 rate-limits.
 */
export class CircuitBreaker {
  private failures = 0;
  private openUntilMs = 0;

  constructor(
    private readonly failureThreshold = 2,
    private readonly cooldownMs = 60_000,
  ) {}

  isOpen(): boolean {
    if (this.openUntilMs === 0) return false;
    if (Date.now() >= this.openUntilMs) {
      this.failures = 0;
      this.openUntilMs = 0;
      return false;
    }
    return true;
  }

  recordSuccess(): void {
    this.failures = 0;
    this.openUntilMs = 0;
  }

  recordFailure(): void {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.openUntilMs = Date.now() + this.cooldownMs;
    }
  }
}
