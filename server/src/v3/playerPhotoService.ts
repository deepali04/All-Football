import axios from 'axios';
import type { ICacheAdapter } from '../infrastructure/cache.js';

const WIKI_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_HEADERS = {
  // Wikimedia asks API clients to send a descriptive User-Agent with contact info.
  'User-Agent': 'All-Football/3.0 (https://github.com/deepali04/All-Football)',
  Accept: 'application/json',
};

const FOUND_TTL_SECONDS = 7 * 24 * 60 * 60; // photos rarely change
const MISS_TTL_SECONDS = 24 * 60 * 60; // retry misses daily
const MAX_CONCURRENCY = 6;
const FOOTBALL_DESC = /(footballer|soccer|football player|goalkeeper)/i;

export interface PlayerPhotoRequest {
  id: string;
  name: string;
  age?: number | null;
}

interface WikiSummary {
  type?: string;
  description?: string;
  thumbnail?: { source?: string };
}

export type WikiFetcher = (title: string) => Promise<WikiSummary | null>;

const defaultWikiFetcher: WikiFetcher = async (title) => {
  try {
    const res = await axios.get<WikiSummary>(
      `${WIKI_SUMMARY_BASE}/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      { headers: WIKI_HEADERS, timeout: 6000, validateStatus: (s) => s === 200 || s === 404 },
    );
    return res.status === 200 ? res.data : null;
  } catch {
    return null;
  }
};

/**
 * Checks that a Wikipedia summary describes a footballer, and (when we know the
 * player's age) that the birth year in the description is consistent with it.
 * This rejects same-name people such as basketball players or politicians.
 */
export function isMatchingFootballer(summary: WikiSummary, age?: number | null): boolean {
  if (summary.type && summary.type !== 'standard') return false;
  const desc = summary.description ?? '';
  if (!FOOTBALL_DESC.test(desc)) return false;
  if (!summary.thumbnail?.source) return false;

  const born = desc.match(/born (\d{4})/);
  if (born && typeof age === 'number' && age > 0) {
    const expected = new Date().getFullYear() - age;
    if (Math.abs(Number(born[1]) - expected) > 1) return false;
  }
  return true;
}

function candidateTitles(name: string, age?: number | null): string[] {
  const clean = name.trim().replace(/\s+/g, ' ');
  const titles = [clean, `${clean} (footballer)`, `${clean} (soccer)`];
  if (typeof age === 'number' && age > 0) {
    const year = new Date().getFullYear() - age;
    titles.push(`${clean} (footballer, born ${year})`, `${clean} (footballer, born ${year - 1})`);
  }
  return titles;
}

export class PlayerPhotoService {
  private readonly inFlight = new Map<string, Promise<string | null>>();

  constructor(
    private readonly cache: ICacheAdapter,
    private readonly fetchSummary: WikiFetcher = defaultWikiFetcher,
  ) {}

  /** Resolves a photo URL (or null) for one player, using cache and de-duplicating concurrent lookups. */
  async getPhoto(player: PlayerPhotoRequest): Promise<string | null> {
    const key = `v3:player-photo:${player.id}`;
    const cached = await this.cache.get<{ url: string | null }>(key);
    if (cached) return cached.url;

    const pending = this.inFlight.get(player.id);
    if (pending) return pending;

    const lookup = (async () => {
      let url: string | null = null;
      for (const title of candidateTitles(player.name, player.age)) {
        const summary = await this.fetchSummary(title);
        if (summary && isMatchingFootballer(summary, player.age)) {
          url = summary.thumbnail?.source ?? null;
          break;
        }
      }
      await this.cache.set(key, { url }, url ? FOUND_TTL_SECONDS : MISS_TTL_SECONDS);
      return url;
    })().finally(() => this.inFlight.delete(player.id));

    this.inFlight.set(player.id, lookup);
    return lookup;
  }

  /** Resolves photos for many players with bounded concurrency. */
  async getPhotos(players: PlayerPhotoRequest[]): Promise<Record<string, string | null>> {
    const result: Record<string, string | null> = {};
    const queue = [...players];
    const workers = Array.from({ length: Math.min(MAX_CONCURRENCY, queue.length) }, async () => {
      while (queue.length > 0) {
        const next = queue.shift();
        if (!next) break;
        result[next.id] = await this.getPhoto(next);
      }
    });
    await Promise.all(workers);
    return result;
  }
}
