import { describe, expect, it } from 'vitest';
import { createInitialMatches } from '../src/data/catalog.js';
import { InMemoryEventStream, LatencyTracker } from '../src/streaming/eventStream.js';

describe('LatencyTracker & InMemoryEventStream', () => {
  it('computes accurate p50, p95, avg, and max percentiles', () => {
    const tracker = new LatencyTracker();
    const samples = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
    for (const value of samples) {
      tracker.recordPublished();
      tracker.recordConsumed(value);
    }

    const snap = tracker.snapshot('IN_MEMORY');
    expect(snap.eventsPublished).toBe(10);
    expect(snap.eventsConsumed).toBe(10);
    expect(snap.latency.sampleCount).toBe(10);
    expect(snap.latency.avgMs).toBe(11);
    expect(snap.latency.p50Ms).toBe(12);
    expect(snap.latency.p95Ms).toBe(20);
    expect(snap.latency.maxMs).toBe(20);
  });

  it('fans out match updates to subscribers in under 100ms and cleans up on unsubscribe', async () => {
    const stream = new InMemoryEventStream();
    const sampleMatch = createInitialMatches()[0];
    const received: Array<{ eventId: string; latencyMs: number }> = [];

    const unsubscribe = stream.subscribe((msg, brokerLatencyMs) => {
      received.push({ eventId: msg.eventId, latencyMs: brokerLatencyMs });
    });

    for (let i = 0; i < 24; i++) {
      await stream.publish({
        eventId: `ev-${i}`,
        match: sampleMatch,
        emittedAtMs: Date.now(),
      });
    }

    // Flush microtask queue
    await new Promise((r) => setTimeout(r, 25));

    expect(received).toHaveLength(24);
    const stats = stream.getStats();
    expect(stats.eventsPublished).toBe(24);
    expect(stats.eventsConsumed).toBe(24);
    expect(stats.latency.p95Ms).toBeLessThan(100);

    unsubscribe();
    await stream.publish({
      eventId: 'ev-after-unsub',
      match: sampleMatch,
      emittedAtMs: Date.now(),
    });
    await new Promise((r) => setTimeout(r, 15));
    expect(received).toHaveLength(24);

    await stream.close();
  });
});
