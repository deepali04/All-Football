import { PLAYERS } from '../data/catalog.js';
import type { IUserRepository } from '../infrastructure/userRepository.js';
import type { IMatchEventStream } from '../streaming/eventStream.js';
import type { LiveMatch, MatchEvent, MatchEventType, MatchSide, PredictionPick } from '../types/football.js';

export interface SimulatorOptions {
  baseTickMs: number;
  matchesPerTick?: number;
}

/**
 * Zero-key 24-match concurrent European soccer simulator.
 * Publishes realistic telemetry (goals, xG, shots, possession, cards, momentum) through IMatchEventStream.
 */
export class LiveMatchSimulator {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private paused = false;
  private speedMultiplier = 1;
  private cursor = 0;
  private eventSeq = 1;
  private readonly htTicks = new Map<string, number>();
  private readonly ftTicks = new Map<string, number>();

  constructor(
    private readonly getMatches: () => LiveMatch[],
    private readonly eventStream: IMatchEventStream,
    private readonly users: IUserRepository,
    private readonly options: SimulatorOptions,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.scheduleNextTick();
  }

  stop(): void {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  setConfig(paused?: boolean | null, speedMultiplier?: number | null): void {
    if (typeof paused === 'boolean') {
      this.paused = paused;
    }
    if (typeof speedMultiplier === 'number' && Number.isFinite(speedMultiplier)) {
      this.speedMultiplier = Math.max(0.5, Math.min(8, speedMultiplier));
    }
    if (this.running) {
      if (this.timer) clearTimeout(this.timer);
      this.scheduleNextTick();
    }
  }

  isPaused(): boolean {
    return this.paused;
  }

  getSpeed(): number {
    return this.speedMultiplier;
  }

  private scheduleNextTick(): void {
    if (!this.running) return;
    const delayMs = Math.max(250, Math.round(this.options.baseTickMs / this.speedMultiplier));
    this.timer = setTimeout(() => {
      void this.tick().finally(() => {
        this.scheduleNextTick();
      });
    }, delayMs);
  }

  /**
   * Advances a batch of concurrent simulated matches and publishes updates to the event stream.
   */
  async tick(): Promise<number> {
    if (this.paused) return 0;

    const simMatches = this.getMatches().filter((m) => m.source === 'SIMULATOR');
    if (simMatches.length === 0) return 0;

    const batchSize = Math.min(this.options.matchesPerTick ?? 4, simMatches.length);
    let published = 0;

    for (let i = 0; i < batchSize; i++) {
      const idx = (this.cursor + i) % simMatches.length;
      const current = simMatches[idx];
      const { nextMatch, latestEvent } = this.advanceMatch(current);

      const emittedAtMs = Date.now();
      nextMatch.updatedAtMs = emittedAtMs;
      if (latestEvent) {
        latestEvent.emittedAtMs = emittedAtMs;
      }

      await this.eventStream.publish({
        eventId: latestEvent?.id ?? `tick_${nextMatch.id}_${this.eventSeq++}`,
        match: nextMatch,
        latestEvent,
        emittedAtMs,
      });
      published += 1;

      if (current.status !== 'FT' && nextMatch.status === 'FT') {
        const winner: PredictionPick =
          nextMatch.homeScore > nextMatch.awayScore
            ? 'HOME'
            : nextMatch.awayScore > nextMatch.homeScore
              ? 'AWAY'
              : 'DRAW';
        void this.users.settleMatchPredictions(nextMatch.id, winner);
      }
    }

    this.cursor = (this.cursor + batchSize) % simMatches.length;
    return published;
  }

  /**
   * Forces an immediate simulated goal for interactive demos or tests.
   */
  async triggerGoal(matchId?: string): Promise<LiveMatch | null> {
    const simMatches = this.getMatches().filter((m) => m.source === 'SIMULATOR');
    const target = matchId
      ? simMatches.find((m) => m.id === matchId)
      : simMatches.find((m) => m.status === 'LIVE') ?? simMatches[0];
    if (!target) return null;

    const side: MatchSide = Math.random() < 0.55 ? 'HOME' : 'AWAY';
    const nextMatch = this.cloneMatch(target);
    if (nextMatch.status !== 'LIVE') {
      nextMatch.status = 'LIVE';
      nextMatch.minute = Math.max(12, Math.min(82, nextMatch.minute || 54));
    }

    const goalEvent = this.applyDiscreteEvent(nextMatch, 'GOAL', side);
    const emittedAtMs = Date.now();
    nextMatch.updatedAtMs = emittedAtMs;
    goalEvent.emittedAtMs = emittedAtMs;

    await this.eventStream.publish({
      eventId: goalEvent.id,
      match: nextMatch,
      latestEvent: goalEvent,
      emittedAtMs,
    });
    return nextMatch;
  }

  private cloneMatch(match: LiveMatch): LiveMatch {
    return {
      ...match,
      stats: { ...match.stats },
      events: [...match.events],
      momentum: [...match.momentum],
      lineups: match.lineups,
    };
  }

  private pickPlayer(teamId: number, excludeName?: string): string {
    const teamPlayers = PLAYERS.filter((p) => p.teamId === teamId && p.position !== 'GK');
    const pool = teamPlayers.filter((p) => p.name !== excludeName);
    if (pool.length === 0) return 'Club Striker';
    return pool[Math.floor(Math.random() * pool.length)].name;
  }

  private advanceMatch(current: LiveMatch): { nextMatch: LiveMatch; latestEvent?: MatchEvent } {
    const next = this.cloneMatch(current);

    // Halftime dwell (2 ticks then resume 46')
    if (next.status === 'HT') {
      const count = (this.htTicks.get(next.id) ?? 0) + 1;
      if (count >= 2) {
        this.htTicks.delete(next.id);
        next.status = 'LIVE';
        next.minute = 46;
      } else {
        this.htTicks.set(next.id, count);
      }
      return { nextMatch: next };
    }

    // Full-time dwell (3 ticks then restart a fresh matchday cycle so 20+ matches stay live 24/7)
    if (next.status === 'FT') {
      const count = (this.ftTicks.get(next.id) ?? 0) + 1;
      if (count >= 3) {
        this.ftTicks.delete(next.id);
        next.status = 'LIVE';
        next.minute = 1;
        next.homeScore = 0;
        next.awayScore = 0;
        next.kickoffIso = new Date().toISOString();
        next.events = [];
        next.momentum = [{ minute: 1, value: 0 }];
        next.stats = {
          homePossession: 50,
          awayPossession: 50,
          homeShots: 0,
          awayShots: 0,
          homeShotsOnTarget: 0,
          awayShotsOnTarget: 0,
          homeXg: 0,
          awayXg: 0,
          homePasses: 8,
          awayPasses: 8,
          homePassAccuracy: 88,
          awayPassAccuracy: 87,
          homeCorners: 0,
          awayCorners: 0,
          homeFouls: 0,
          awayFouls: 0,
          homeYellowCards: 0,
          awayYellowCards: 0,
          homeRedCards: 0,
          awayRedCards: 0,
        };
      } else {
        this.ftTicks.set(next.id, count);
      }
      return { nextMatch: next };
    }

    if (next.status === 'SCHEDULED') {
      next.status = 'LIVE';
      next.minute = 1;
      return { nextMatch: next };
    }

    // LIVE progression
    next.minute += 1;

    if (next.minute === 45) {
      next.status = 'HT';
      this.htTicks.set(next.id, 0);
      return { nextMatch: next };
    }

    if (next.minute >= 90) {
      next.minute = 90;
      next.status = 'FT';
      this.ftTicks.set(next.id, 0);
      return { nextMatch: next };
    }

    // Smooth continuous telemetry update (possession, passes, momentum)
    const swing = Math.round((Math.random() - 0.49) * 4);
    next.stats.homePossession = Math.max(32, Math.min(68, next.stats.homePossession + swing));
    next.stats.awayPossession = 100 - next.stats.homePossession;
    next.stats.homePasses += Math.round(5 + Math.random() * 6);
    next.stats.awayPasses += Math.round(5 + Math.random() * 6);

    const prevMomentum = next.momentum[next.momentum.length - 1]?.value ?? 0;
    const nextMomentum = Math.max(
      -95,
      Math.min(95, Math.round(prevMomentum * 0.65 + (Math.random() - 0.48) * 55)),
    );
    if (next.momentum.length === 0 || next.minute - next.momentum[next.momentum.length - 1].minute >= 3) {
      next.momentum.push({ minute: next.minute, value: nextMomentum });
      if (next.momentum.length > 24) {
        next.momentum.shift();
      }
    }

    // Probability-weighted discrete match events
    const roll = Math.random();
    const attackingSide: MatchSide =
      Math.random() < next.stats.homePossession / 100 ? 'HOME' : 'AWAY';

    let latestEvent: MatchEvent | undefined;

    if (roll < 0.085) {
      latestEvent = this.applyDiscreteEvent(next, 'GOAL', attackingSide);
    } else if (roll < 0.22) {
      latestEvent = this.applyDiscreteEvent(next, 'BIG_CHANCE', attackingSide);
    } else if (roll < 0.30) {
      latestEvent = this.applyDiscreteEvent(
        next,
        'YELLOW_CARD',
        attackingSide === 'HOME' ? 'AWAY' : 'HOME',
      );
    } else if (roll < 0.36 && next.minute >= 58) {
      latestEvent = this.applyDiscreteEvent(next, 'SUBSTITUTION', attackingSide);
    } else if (roll < 0.385 && next.minute >= 30) {
      latestEvent = this.applyDiscreteEvent(next, 'VAR_CHECK', attackingSide);
    } else if (roll < 0.395 && next.minute >= 50) {
      latestEvent = this.applyDiscreteEvent(
        next,
        'RED_CARD',
        attackingSide === 'HOME' ? 'AWAY' : 'HOME',
      );
    } else if (roll < 0.65) {
      // Routine shot / corner / foul tick without flooding the event feed
      if (attackingSide === 'HOME') {
        next.stats.homeShots += 1;
        next.stats.homeXg = Number((next.stats.homeXg + 0.06 + Math.random() * 0.08).toFixed(2));
        if (Math.random() < 0.42) next.stats.homeShotsOnTarget += 1;
        if (Math.random() < 0.35) next.stats.homeCorners += 1;
      } else {
        next.stats.awayShots += 1;
        next.stats.awayXg = Number((next.stats.awayXg + 0.06 + Math.random() * 0.08).toFixed(2));
        if (Math.random() < 0.42) next.stats.awayShotsOnTarget += 1;
        if (Math.random() < 0.35) next.stats.awayCorners += 1;
      }
    }

    return { nextMatch: next, latestEvent };
  }

  private applyDiscreteEvent(
    match: LiveMatch,
    type: MatchEventType,
    side: MatchSide,
  ): MatchEvent {
    const team = side === 'HOME' ? match.homeTeam : match.awayTeam;
    const playerName = this.pickPlayer(team.id);
    const assistName = type === 'GOAL' ? this.pickPlayer(team.id, playerName) : undefined;
    let detail = '';

    if (type === 'GOAL') {
      if (side === 'HOME') {
        match.homeScore += 1;
        match.stats.homeShots += 1;
        match.stats.homeShotsOnTarget += 1;
        match.stats.homeXg = Number((match.stats.homeXg + 0.34).toFixed(2));
      } else {
        match.awayScore += 1;
        match.stats.awayShots += 1;
        match.stats.awayShotsOnTarget += 1;
        match.stats.awayXg = Number((match.stats.awayXg + 0.34).toFixed(2));
      }
      detail = assistName
        ? `Goal! ${playerName} finishes cleanly from ${assistName}'s through ball`
        : `Goal! Emphatic strike into the corner by ${playerName}`;
      match.momentum.push({ minute: match.minute, value: side === 'HOME' ? 88 : -88 });
    } else if (type === 'BIG_CHANCE') {
      if (side === 'HOME') {
        match.stats.homeShots += 1;
        match.stats.homeShotsOnTarget += 1;
        match.stats.homeXg = Number((match.stats.homeXg + 0.24).toFixed(2));
        match.stats.homeCorners += 1;
      } else {
        match.stats.awayShots += 1;
        match.stats.awayShotsOnTarget += 1;
        match.stats.awayXg = Number((match.stats.awayXg + 0.24).toFixed(2));
        match.stats.awayCorners += 1;
      }
      detail = `Big chance! ${playerName} forces a fingertip save near the post`;
    } else if (type === 'YELLOW_CARD') {
      if (side === 'HOME') {
        match.stats.homeYellowCards += 1;
        match.stats.homeFouls += 1;
      } else {
        match.stats.awayYellowCards += 1;
        match.stats.awayFouls += 1;
      }
      detail = `Yellow card shown to ${playerName} for a late challenge`;
    } else if (type === 'RED_CARD') {
      if (side === 'HOME') {
        match.stats.homeRedCards += 1;
        match.stats.homeFouls += 1;
      } else {
        match.stats.awayRedCards += 1;
        match.stats.awayFouls += 1;
      }
      detail = `Red card! ${playerName} sent off after denying a clear goalscoring opportunity`;
    } else if (type === 'SUBSTITUTION') {
      const incoming = this.pickPlayer(team.id, playerName);
      detail = `Tactical switch: ${incoming} replaces ${playerName}`;
    } else {
      detail = `VAR check completed — play continues at ${match.venue}`;
    }

    const event: MatchEvent = {
      id: `${match.id}-ev-${Date.now()}-${this.eventSeq++}`,
      matchId: match.id,
      minute: match.minute,
      type,
      side,
      teamId: team.id,
      playerName,
      assistName,
      detail,
      emittedAtMs: Date.now(),
    };

    match.events = [...match.events, event].slice(-25);
    return event;
  }
}
