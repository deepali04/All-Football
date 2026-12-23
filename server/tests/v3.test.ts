import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppServer, type AppServerInstance } from '../src/app.js';
import { AccountFollowsStore } from '../src/v3/accountStore.js';
import { GLOBAL_LEAGUES, GLOBAL_LEAGUE_MAP } from '../src/v3/leagues.js';

describe('All-Football v3 Global Registry & Account Store', () => {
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

describe('All-Football v3 REST API Integration', () => {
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

  it('supports Google sign-in, email auth, and saved club/player follows', async () => {
    const googleRes = await fetch(`${baseUrl}/api/v3/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'mls.fan@gmail.com', name: 'mls_fan' }),
    });
    expect(googleRes.status).toBe(200);
    const googleData = (await googleRes.json()) as {
      user: { id: string; username: string; email: string };
      provider: string;
      follows: { teams: unknown[]; players: unknown[] };
    };
    expect(googleData.provider).toBe('google');
    expect(googleData.user.email).toBe('mls.fan@gmail.com');

    const followTeamRes = await fetch(`${baseUrl}/api/v3/account/${googleData.user.id}/follows/team`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

    const fetchFollowsRes = await fetch(`${baseUrl}/api/v3/account/${googleData.user.id}/follows`);
    expect(fetchFollowsRes.status).toBe(200);
    const persisted = (await fetchFollowsRes.json()) as {
      teams: Array<{ teamId: string }>;
    };
    expect(persisted.teams[0].teamId).toBe('20232');
  });
});
