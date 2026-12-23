import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppServer, type AppServerInstance } from '../src/app.js';

describe('All-Football v2 Server Integration (REST + Apollo GraphQL)', () => {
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

  it('serves REST /api/health, /api/metrics, /api/leagues, and /api/matches', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { status: string; activeMatches: number };
    expect(health.status).toBe('ok');
    expect(health.activeMatches).toBe(24);

    const matchesRes = await fetch(`${baseUrl}/api/matches?leagueId=39`);
    expect(matchesRes.status).toBe(200);
    const matchesJson = (await matchesRes.json()) as { count: number; matches: Array<{ leagueId: number }> };
    expect(matchesJson.count).toBeGreaterThanOrEqual(4);
    expect(matchesJson.matches.every((m) => m.leagueId === 39)).toBe(true);

    const standingsRes = await fetch(`${baseUrl}/api/leagues/39/standings`);
    expect(standingsRes.status).toBe(200);
    const standingsJson = (await standingsRes.json()) as { count: number };
    expect(standingsJson.count).toBeGreaterThanOrEqual(8);
  });

  it('executes GraphQL queries and mutations (follow & prediction)', async () => {
    const gql = async (query: string, variables?: Record<string, unknown>) => {
      const res = await fetch(`${baseUrl}/graphql`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
      });
      expect(res.status).toBe(200);
      return (await res.json()) as { data?: Record<string, unknown>; errors?: unknown[] };
    };

    const queryRes = await gql(`
      query {
        leagues { id code name }
        liveMatches { id leagueId homeTeam { name } awayTeam { name } }
        search(query: "Arsenal") { teams { id name } players { id name } }
      }
    `);
    expect(queryRes.errors).toBeUndefined();
    const leagues = queryRes.data?.leagues as Array<{ id: number }>;
    const liveMatches = queryRes.data?.liveMatches as Array<{ id: string }>;
    expect(leagues).toHaveLength(6);
    expect(liveMatches).toHaveLength(24);

    const followRes = await gql(
      `mutation($userId: ID!, $teamId: Int!) {
        toggleFollowTeam(userId: $userId, teamId: $teamId) { id followedTeamIds }
      }`,
      { userId: 'demo-analyst', teamId: 50 },
    );
    expect(followRes.errors).toBeUndefined();
    const profile = followRes.data?.toggleFollowTeam as { followedTeamIds: number[] };
    expect(profile.followedTeamIds).toContain(50);

    const predRes = await gql(
      `mutation($input: CreatePredictionInput!) {
        createPrediction(input: $input) { id matchId pick status potentialReward }
      }`,
      { input: { userId: 'demo-analyst', matchId: liveMatches[0].id, pick: 'HOME', stakeCoins: 25 } },
    );
    expect(predRes.errors).toBeUndefined();
    const pred = predRes.data?.createPrediction as { pick: string; status: string; potentialReward: number };
    expect(pred.pick).toBe('HOME');
    expect(pred.status).toBe('PENDING');
    expect(pred.potentialReward).toBe(50);
  });
});
