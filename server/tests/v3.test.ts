import { createSign, generateKeyPairSync } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppServer, type AppServerInstance } from '../src/app.js';
import { InMemoryCacheAdapter } from '../src/infrastructure/cache.js';
import { AccountFollowsStore } from '../src/v3/accountStore.js';
import { createFirebaseTokenVerifier } from '../src/v3/firebaseAuth.js';
import { GLOBAL_LEAGUES, GLOBAL_LEAGUE_MAP } from '../src/v3/leagues.js';
import { isMatchingFootballer, PlayerPhotoService } from '../src/v3/playerPhotoService.js';

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

const { privateKey: testPrivateKey, publicKey: testPublicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function signTestFirebaseJwt(claims: Record<string, unknown>, kid = 'test-key-1'): string {
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }));
  const payload = base64Url(JSON.stringify(claims));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = base64Url(signer.sign(testPrivateKey));
  return `${header}.${payload}.${signature}`;
}

describe('GoalMate v3 Global Registry & Account Store', () => {
  it('registers 16 global leagues including MLS with official light & dark logos and multi-year seasons', () => {
    expect(GLOBAL_LEAGUES.length).toBe(16);

    const mls = GLOBAL_LEAGUE_MAP.get('usa.1');
    expect(mls).toBeDefined();
    expect(mls?.name).toBe('MLS');
    expect(mls?.tier).toBe('top');
    expect(mls?.logoLight).toMatch(/^https:\/\//);
    expect(mls?.logoDark).toMatch(/^https:\/\//);
    expect(mls?.availableSeasons).toContain(2025);
    expect(mls?.availableSeasons).toContain(2024);

    const epl = GLOBAL_LEAGUE_MAP.get('eng.1');
    expect(epl?.name).toBe('Premier League');
    expect(epl?.availableSeasons.length).toBeGreaterThanOrEqual(4);
  });

  it('persists and toggles followed clubs and players per user cleanly', () => {
    const store = new AccountFollowsStore();
    expect(store.getFollows('u1')).toEqual({ teams: [], players: [] });

    const afterAddTeam = store.toggleTeam('u1', {
      leagueSlug: 'usa.1',
      teamId: '20232',
      teamName: 'Inter Miami CF',
      teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
    });
    expect(afterAddTeam.teams).toHaveLength(1);
    expect(afterAddTeam.teams[0].teamName).toBe('Inter Miami CF');

    const afterAddPlayer = store.togglePlayer('u1', {
      leagueSlug: 'usa.1',
      teamId: '20232',
      playerId: '45843',
      playerName: 'Lionel Messi',
      teamName: 'Inter Miami CF',
      teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
      position: 'Forward',
    });
    expect(afterAddPlayer.players).toHaveLength(1);
    expect(afterAddPlayer.players[0].playerName).toBe('Lionel Messi');

    const afterRemoveTeam = store.toggleTeam('u1', afterAddTeam.teams[0]);
    expect(afterRemoveTeam.teams).toHaveLength(0);
    expect(afterRemoveTeam.players).toHaveLength(1);
  });
});

describe('GoalMate v3 REST API Integration', () => {
  let instance: AppServerInstance;
  let baseUrl: string;

  beforeAll(async () => {
    instance = await createAppServer({
      port: 0,
      autoStartStreaming: false,
      dataMode: 'simulator',
      redisUrl: '',
      mongodbUri: '',
      kafkaBrokers: [],
      verifyFirebaseToken: createFirebaseTokenVerifier('charismatic-airway-74flp', async () => ({
        'test-key-1': testPublicKey,
      })),
    });
    const started = await instance.start(0);
    baseUrl = started.url;
  });

  afterAll(async () => {
    await instance.stop();
  });

  it('serves GET /api/v3/leagues with 16 leagues including MLS', async () => {
    const res = await fetch(`${baseUrl}/api/v3/leagues`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { count: number; leagues: Array<{ slug: string; name: string }> };
    expect(body.count).toBe(16);
    expect(body.leagues.some((l) => l.slug === 'usa.1' && l.name === 'MLS')).toBe(true);
    expect(body.leagues.some((l) => l.slug === 'eng.1')).toBe(true);
  });

  it('enforces Firebase ID token verification on Google sign-in and account follows', async () => {
    // Reject spoofed raw email without a Firebase ID token
    const spoofRes = await fetch(`${baseUrl}/api/v3/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'victim@gmail.com', name: 'victim' }),
    });
    expect(spoofRes.status).toBe(401);

    // Reject unauthenticated follows read
    const unauthFollowsRes = await fetch(`${baseUrl}/api/v3/account/uid-mls-1/follows`);
    expect(unauthFollowsRes.status).toBe(401);

    const nowSec = Math.floor(Date.now() / 1000);
    const idToken = signTestFirebaseJwt({
      aud: 'charismatic-airway-74flp',
      iss: 'https://securetoken.google.com/charismatic-airway-74flp',
      sub: 'uid-mls-1',
      email: 'mls.fan@gmail.com',
      name: 'mls_fan',
      iat: nowSec - 10,
      exp: nowSec + 3600,
    });

    const googleRes = await fetch(`${baseUrl}/api/v3/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    expect(googleRes.status).toBe(200);
    const googleData = (await googleRes.json()) as {
      user: { id: string; username: string; email: string };
      provider: string;
      follows: { teams: unknown[]; players: unknown[] };
    };
    expect(googleData.provider).toBe('google');
    expect(googleData.user.id).toBe('uid-mls-1');
    expect(googleData.user.email).toBe('mls.fan@gmail.com');

    // Reject cross-user access (403)
    const crossUserRes = await fetch(`${baseUrl}/api/v3/account/other-uid/follows`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    expect(crossUserRes.status).toBe(403);

    const followTeamRes = await fetch(`${baseUrl}/api/v3/account/${googleData.user.id}/follows/team`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        leagueSlug: 'usa.1',
        teamId: '20232',
        teamName: 'Inter Miami CF',
        teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
      }),
    });
    expect(followTeamRes.status).toBe(200);
    const followsAfter = (await followTeamRes.json()) as {
      teams: Array<{ teamId: string; teamName: string }>;
    };
    expect(followsAfter.teams).toHaveLength(1);
    expect(followsAfter.teams[0].teamName).toBe('Inter Miami CF');

    const fetchFollowsRes = await fetch(`${baseUrl}/api/v3/account/${googleData.user.id}/follows`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    expect(fetchFollowsRes.status).toBe(200);
    const persisted = (await fetchFollowsRes.json()) as {
      teams: Array<{ teamId: string }>;
    };
    expect(persisted.teams[0].teamId).toBe('20232');
  });

  it('validates footballer summaries and resolves batch player photos via POST /api/v3/player-photos', async () => {
    expect(
      isMatchingFootballer(
        { type: 'standard', description: 'English footballer (born 2001)', thumbnail: { source: 'https://img/saka.jpg' } },
        25,
      ),
    ).toBe(true);
    // Reject non-footballer or wrong birth year
    expect(
      isMatchingFootballer(
        { type: 'standard', description: 'American actor (born 1980)', thumbnail: { source: 'https://img/actor.jpg' } },
        25,
      ),
    ).toBe(false);
    expect(
      isMatchingFootballer(
        { type: 'standard', description: 'English footballer (born 1975)', thumbnail: { source: 'https://img/old.jpg' } },
        25,
      ),
    ).toBe(false);

    const cache = new InMemoryCacheAdapter();
    let calls = 0;
    const svc = new PlayerPhotoService(cache, async (title) => {
      calls += 1;
      if (title === 'Bukayo Saka') {
        return {
          type: 'standard',
          description: 'English footballer (born 2001)',
          thumbnail: { source: 'https://img/bukayo.jpg' },
        };
      }
      return null;
    });

    const batch = await svc.getPhotos([
      { id: '1', name: 'Bukayo Saka', age: 25 },
      { id: '2', name: 'Unknown Player', age: 22 },
    ]);
    expect(batch['1']).toBe('https://img/bukayo.jpg');
    expect(batch['2']).toBeNull();

    // Second lookup for id 1 should hit cache without another fetch
    const prevCalls = calls;
    expect(await svc.getPhoto({ id: '1', name: 'Bukayo Saka', age: 25 })).toBe('https://img/bukayo.jpg');
    expect(calls).toBe(prevCalls);

    // Endpoint smoke test with empty list
    const endpointRes = await fetch(`${baseUrl}/api/v3/player-photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ players: [] }),
    });
    expect(endpointRes.status).toBe(200);
    expect(await endpointRes.json()).toEqual({ photos: {} });
  });
});
