import { createClient } from 'graphql-ws';
import WebSocket from 'ws';
import { createAppServer } from './app.js';

interface BenchmarkResult {
  concurrentMatches: number;
  framesDelivered: number;
  elapsedMs: number;
  throughputEventsPerSec: number;
  brokerLatencyMs: { p50: number; p95: number; avg: number; max: number };
  endToEndWsLatencyMs: { p50: number; p95: number; avg: number; max: number };
  slaUnder100ms: boolean;
}

function summarize(samples: number[]): { p50: number; p95: number; avg: number; max: number } {
  if (samples.length === 0) return { p50: 0, p95: 0, avg: 0, max: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const p50 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.5))];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return {
    p50: Number(p50.toFixed(2)),
    p95: Number(p95.toFixed(2)),
    avg: Number((sum / sorted.length).toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

async function runBenchmark(): Promise<void> {
  const TARGET_FRAMES = 240;

  const instance = await createAppServer({
    port: 0,
    autoStartStreaming: false,
    dataMode: 'simulator',
    redisUrl: '',
    mongodbUri: '',
    kafkaBrokers: [],
  });

  const { wsUrl } = await instance.start(0);
  const wsClient = createClient({
    url: wsUrl,
    webSocketImpl: WebSocket,
  });

  const wsLatencies: number[] = [];
  const brokerLatencies: number[] = [];
  const distinctMatchIds = new Set<string>();

  const startedAt = performance.now();

  await new Promise<void>((resolve, reject) => {
    const unsubscribe = wsClient.subscribe<{
      matchUpdated: {
        eventId: string;
        emittedAtMs: number;
        brokerLatencyMs: number;
        match: { id: string; minute: number; homeScore: number; awayScore: number };
      };
    }>(
      {
        query: `
          subscription BenchmarkStream {
            matchUpdated {
              eventId
              emittedAtMs
              brokerLatencyMs
              match {
                id
                minute
                homeScore
                awayScore
              }
            }
          }
        `,
      },
      {
        next: (payload) => {
          const env = payload.data?.matchUpdated;
          if (!env) return;
          const e2eMs = Math.max(0.1, Date.now() - env.emittedAtMs);
          wsLatencies.push(e2eMs);
          brokerLatencies.push(env.brokerLatencyMs);
          distinctMatchIds.add(env.match.id);

          if (wsLatencies.length >= TARGET_FRAMES) {
            unsubscribe();
            resolve();
          }
        },
        error: (err) => reject(err),
        complete: () => resolve(),
      },
    );

    // Wait briefly for subscription registration, then drive 60 simulator ticks x 4 matches = 240 frames
    setTimeout(async () => {
      try {
        for (let i = 0; i < Math.ceil(TARGET_FRAMES / 4) + 2; i++) {
          if (wsLatencies.length >= TARGET_FRAMES) break;
          await instance.simulator.tick();
          await new Promise((r) => setTimeout(r, 8));
        }
      } catch (err) {
        reject(err);
      }
    }, 150);
  });

  const elapsedMs = Number((performance.now() - startedAt).toFixed(1));
  const endToEndWsLatencyMs = summarize(wsLatencies);
  const brokerLatencyMs = summarize(brokerLatencies);

  const result: BenchmarkResult = {
    concurrentMatches: distinctMatchIds.size,
    framesDelivered: wsLatencies.length,
    elapsedMs,
    throughputEventsPerSec: Number(((wsLatencies.length / elapsedMs) * 1000).toFixed(1)),
    brokerLatencyMs,
    endToEndWsLatencyMs,
    slaUnder100ms: endToEndWsLatencyMs.p95 < 100,
  };

  console.log(JSON.stringify(result, null, 2));

  await wsClient.dispose();
  await instance.stop();
}

runBenchmark().catch((err) => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
