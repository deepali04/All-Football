import { describe, expect, it } from 'vitest';
import { createInitialMatches, LEAGUES } from '../src/data/catalog.js';
import { InMemoryUserRepository } from '../src/infrastructure/userRepository.js';
import { LiveMatchSimulator } from '../src/simulator/matchSimulator.js';
import { InMemoryEventStream } from '../src/streaming/eventStream.js';

describe('LiveMatchSimulator (24 concurrent European matches)', () => {
  it('initializes 24 concurrent fixtures spanning all 6 European competitions', () => {
    const matches = createInitialMatches();
    expect(matches.length).toBeGreaterThanOrEqual(24);
    const coveredLeagues = new Set(matches.map((m) => m.leagueId));
    expect(coveredLeagues.size).toBe(LEAGUES.length);
  });

  it('publishes batched ticks preserving possession and xG invariants', async () => {
    const matches = createInitialMatches();
    const matchMap = new Map(matches.map((m) => [m.id, m]));
    const stream = new InMemoryEventStream();
    const users = new InMemoryUserRepository();

    stream.subscribe((msg) => {
      matchMap.set(msg.match.id, msg.match);
    });

    const simulator = new LiveMatchSimulator(
      () => Array.from(matchMap.values()),
      stream,
      users,
      { baseTickMs: 500, matchesPerTick: 6 },
    );

    const published = await simulator.tick();
    await new Promise((r) => setTimeout(r, 20));

    expect(published).toBe(6);
    for (const match of matchMap.values()) {
      expect(match.stats.homePossession + match.stats.awayPossession).toBe(100);
      expect(match.stats.homeXg).toBeGreaterThanOrEqual(0);
      expect(match.stats.awayXg).toBeGreaterThanOrEqual(0);
    }

    simulator.setConfig(true, 4);
    expect(simulator.isPaused()).toBe(true);
    expect(simulator.getSpeed()).toBe(4);
    expect(await simulator.tick()).toBe(0);

    await stream.close();
  });

  it('triggers a live goal event and increments score cleanly', async () => {
    const matches = createInitialMatches();
    const target = matches[0];
    const beforeTotal = target.homeScore + target.awayScore;
    const stream = new InMemoryEventStream();
    const users = new InMemoryUserRepository();

    const simulator = new LiveMatchSimulator(() => matches, stream, users, {
      baseTickMs: 1000,
    });

    const updated = await simulator.triggerGoal(target.id);
    expect(updated).not.toBeNull();
    expect((updated!.homeScore + updated!.awayScore)).toBe(beforeTotal + 1);
    const lastEvent = updated!.events[updated!.events.length - 1];
    expect(lastEvent.type).toBe('GOAL');
    expect(lastEvent.playerName.length).toBeGreaterThan(2);

    await stream.close();
  });
});
