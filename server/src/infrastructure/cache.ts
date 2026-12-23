import { createClient, type RedisClientType } from 'redis';

export interface ICacheAdapter {
  readonly backend: 'REDIS' | 'IN_MEMORY';
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  close(): Promise<void>;
}

interface CacheEntry {
  value: string;
  expiresAtMs: number;
}

export class InMemoryCacheAdapter implements ICacheAdapter {
  readonly backend = 'IN_MEMORY' as const;
  private readonly store = new Map<string, CacheEntry>();

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAtMs) {
      this.store.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    this.store.set(key, {
      value: JSON.stringify(value),
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async close(): Promise<void> {
    this.store.clear();
  }
}

export class RedisCacheAdapter implements ICacheAdapter {
  readonly backend = 'REDIS' as const;
  private readonly client: RedisClientType;

  constructor(client: RedisClientType) {
    this.client = client;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async close(): Promise<void> {
    if (this.client.isOpen) {
      await this.client.quit();
    }
  }
}

export async function createCacheAdapter(redisUrl: string): Promise<ICacheAdapter> {
  if (!redisUrl) {
    return new InMemoryCacheAdapter();
  }

  try {
    const client: RedisClientType = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 2500,
        reconnectStrategy: false,
      },
    });
    client.on('error', () => {
      // Handled gracefully by startup fallback
    });
    await client.connect();
    console.log(`[cache] Connected to Redis at ${redisUrl}`);
    return new RedisCacheAdapter(client);
  } catch (err) {
    console.warn(
      `[cache] Redis unavailable (${err instanceof Error ? err.message : 'unknown error'}); falling back to In-Memory cache.`,
    );
    return new InMemoryCacheAdapter();
  }
}
