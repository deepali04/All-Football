import { Kafka, logLevel, type Consumer, type Producer } from 'kafkajs';
import type { LatencyMetrics, LiveMatch, MatchEvent } from '../types/football.js';

export interface StreamEventMessage {
  eventId: string;
  match: LiveMatch;
  latestEvent?: MatchEvent;
  emittedAtMs: number;
}

export type StreamEventHandler = (message: StreamEventMessage, brokerLatencyMs: number) => void;

export interface StreamStatsSnapshot {
  transport: 'KAFKA' | 'IN_MEMORY';
  eventsPublished: number;
  eventsConsumed: number;
  eventsPerSec: number;
  latency: LatencyMetrics;
}

export interface IMatchEventStream {
  readonly transport: 'KAFKA' | 'IN_MEMORY';
  publish(message: StreamEventMessage): Promise<void>;
  subscribe(handler: StreamEventHandler): () => void;
  getStats(): StreamStatsSnapshot;
  close(): Promise<void>;
}

/**
 * Rolling latency & throughput tracker (sliding window of last 250 deliveries).
 */
export class LatencyTracker {
  private readonly samples: number[] = [];
  private readonly deliveryTimestampsMs: number[] = [];
  private readonly maxSamples = 250;
  private eventsPublished = 0;
  private eventsConsumed = 0;

  recordPublished(): void {
    this.eventsPublished += 1;
  }

  recordConsumed(latencyMs: number): void {
    const safeLatency = Math.max(0, Number(latencyMs.toFixed(2)));
    this.eventsConsumed += 1;
    this.samples.push(safeLatency);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    const now = Date.now();
    this.deliveryTimestampsMs.push(now);
    const cutoff = now - 10_000;
    while (this.deliveryTimestampsMs.length > 0 && this.deliveryTimestampsMs[0] < cutoff) {
      this.deliveryTimestampsMs.shift();
    }
  }

  snapshot(transport: 'KAFKA' | 'IN_MEMORY'): StreamStatsSnapshot {
    const now = Date.now();
    const cutoff = now - 10_000;
    while (this.deliveryTimestampsMs.length > 0 && this.deliveryTimestampsMs[0] < cutoff) {
      this.deliveryTimestampsMs.shift();
    }

    const eventsPerSec = Number((this.deliveryTimestampsMs.length / 10).toFixed(2));

    if (this.samples.length === 0) {
      return {
        transport,
        eventsPublished: this.eventsPublished,
        eventsConsumed: this.eventsConsumed,
        eventsPerSec,
        latency: { p50Ms: 0, p95Ms: 0, avgMs: 0, maxMs: 0, sampleCount: 0 },
      };
    }

    const sorted = [...this.samples].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const p50Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.5));
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));

    return {
      transport,
      eventsPublished: this.eventsPublished,
      eventsConsumed: this.eventsConsumed,
      eventsPerSec,
      latency: {
        p50Ms: Number(sorted[p50Idx].toFixed(2)),
        p95Ms: Number(sorted[p95Idx].toFixed(2)),
        avgMs: Number((sum / sorted.length).toFixed(2)),
        maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
        sampleCount: sorted.length,
      },
    };
  }
}

export class InMemoryEventStream implements IMatchEventStream {
  readonly transport = 'IN_MEMORY' as const;
  private readonly handlers = new Set<StreamEventHandler>();
  private readonly tracker = new LatencyTracker();

  async publish(message: StreamEventMessage): Promise<void> {
    this.tracker.recordPublished();
    // Dispatch asynchronously on next microtask to mirror real broker boundary
    queueMicrotask(() => {
      const latencyMs = Math.max(0.2, Date.now() - message.emittedAtMs);
      this.tracker.recordConsumed(latencyMs);
      for (const handler of this.handlers) {
        handler(message, latencyMs);
      }
    });
  }

  subscribe(handler: StreamEventHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  getStats(): StreamStatsSnapshot {
    return this.tracker.snapshot(this.transport);
  }

  async close(): Promise<void> {
    this.handlers.clear();
  }
}

export class KafkaEventStream implements IMatchEventStream {
  readonly transport = 'KAFKA' as const;
  private readonly handlers = new Set<StreamEventHandler>();
  private readonly tracker = new LatencyTracker();

  constructor(
    private readonly producer: Producer,
    private readonly consumer: Consumer,
    private readonly topic: string,
  ) {}

  async startConsuming(): Promise<void> {
    await this.consumer.subscribe({ topic: this.topic, fromBeginning: false });
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;
        try {
          const parsed = JSON.parse(message.value.toString('utf-8')) as StreamEventMessage;
          const latencyMs = Math.max(0, Date.now() - parsed.emittedAtMs);
          this.tracker.recordConsumed(latencyMs);
          for (const handler of this.handlers) {
            handler(parsed, latencyMs);
          }
        } catch (err) {
          console.warn('[kafka] Failed to parse match event payload:', err);
        }
      },
    });
  }

  async publish(message: StreamEventMessage): Promise<void> {
    this.tracker.recordPublished();
    await this.producer.send({
      topic: this.topic,
      messages: [
        {
          key: message.match.id,
          value: JSON.stringify(message),
          timestamp: String(message.emittedAtMs),
        },
      ],
    });
  }

  subscribe(handler: StreamEventHandler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  getStats(): StreamStatsSnapshot {
    return this.tracker.snapshot(this.transport);
  }

  async close(): Promise<void> {
    this.handlers.clear();
    await Promise.allSettled([this.consumer.disconnect(), this.producer.disconnect()]);
  }
}

export async function createMatchEventStream(
  brokers: string[],
  topic: string,
): Promise<IMatchEventStream> {
  if (brokers.length === 0) {
    return new InMemoryEventStream();
  }

  try {
    const kafka = new Kafka({
      clientId: 'all-football-server',
      brokers,
      connectionTimeout: 2500,
      requestTimeout: 3000,
      retry: { retries: 2 },
      logLevel: logLevel.NOTHING,
    });

    const producer = kafka.producer();
    const consumer = kafka.consumer({ groupId: `all-football-consumer-${Date.now()}` });

    await producer.connect();
    await consumer.connect();

    const stream = new KafkaEventStream(producer, consumer, topic);
    await stream.startConsuming();
    console.log(`[streaming] Connected to Kafka/Redpanda (${brokers.join(', ')}) on topic "${topic}"`);
    return stream;
  } catch (err) {
    console.warn(
      `[streaming] Kafka/Redpanda unavailable (${err instanceof Error ? err.message : 'unknown error'}); falling back to In-Memory Event Stream.`,
    );
    return new InMemoryEventStream();
  }
}
