import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { makeExecutableSchema } from '@graphql-tools/schema';
import cors from 'cors';
import express, { type Express } from 'express';
import { useServer } from 'graphql-ws/lib/use/ws';
import { WebSocketServer } from 'ws';
import { loadEnv, type ServerEnv } from './config/env.js';
import { FootballService, type PubSubEvents } from './data/footballService.js';
import { createResolvers, type GraphQLContext } from './graphql/resolvers.js';
import { typeDefs } from './graphql/schema.js';
import { createCacheAdapter, type ICacheAdapter } from './infrastructure/cache.js';
import { TypedPubSub } from './infrastructure/pubsub.js';
import { createUserRepository, type IUserRepository } from './infrastructure/userRepository.js';
import { ProviderCoordinator } from './providers/providerCoordinator.js';
import { createRestRouter } from './rest/routes.js';
import { LiveMatchSimulator } from './simulator/matchSimulator.js';
import { createMatchEventStream, type IMatchEventStream } from './streaming/eventStream.js';
import { AccountFollowsStore } from './v3/accountStore.js';
import { EspnGlobalService } from './v3/espnGlobalService.js';
import type { FirebaseTokenVerifier } from './v3/firebaseAuth.js';
import { PlayerPhotoService } from './v3/playerPhotoService.js';
import { createV3Router } from './v3/routes.js';

export interface AppServerOptions extends Partial<ServerEnv> {
  autoStartStreaming?: boolean;
  verifyFirebaseToken?: FirebaseTokenVerifier;
}

export interface AppServerInstance {
  app: Express;
  httpServer: http.Server;
  apolloServer: ApolloServer<GraphQLContext>;
  football: FootballService;
  espnGlobal: EspnGlobalService;
  eventStream: IMatchEventStream;
  simulator: LiveMatchSimulator;
  providers: ProviderCoordinator;
  cache: ICacheAdapter;
  users: IUserRepository;
  env: ServerEnv;
  start: (port?: number) => Promise<{ port: number; url: string; wsUrl: string }>;
  stop: () => Promise<void>;
}

export async function createAppServer(overrides?: AppServerOptions): Promise<AppServerInstance> {
  const { autoStartStreaming = true, verifyFirebaseToken, ...envOverrides } = overrides ?? {};
  const env: ServerEnv = { ...loadEnv(), ...envOverrides };

  const cache = await createCacheAdapter(env.redisUrl);
  const users = await createUserRepository(env.mongodbUri, env.mongodbDb);
  const pubsub = new TypedPubSub<PubSubEvents>();
  const football = new FootballService(cache, users, pubsub, env.dataMode);
  const espnGlobal = new EspnGlobalService(cache);
  const playerPhotos = new PlayerPhotoService(cache);
  const followsStore = new AccountFollowsStore();

  const eventStream = await createMatchEventStream(env.kafkaBrokers, env.kafkaTopic);
  const simulator = new LiveMatchSimulator(
    () => football.getAllStoredMatches(),
    eventStream,
    users,
    { baseTickMs: env.simulatorTickMs, matchesPerTick: 4 },
  );
  const providers = new ProviderCoordinator(env, cache, eventStream, () => football.getDataMode());
  football.attachStreamingRuntime(eventStream, simulator, providers);

  // Fan out consumed Kafka / In-Memory events straight into FootballService + graphql-ws subscriptions
  const unsubscribeStream = eventStream.subscribe((message, brokerLatencyMs) => {
    football.upsertMatch(message.match, message.latestEvent, brokerLatencyMs);
  });

  let metricsBroadcastTimer: ReturnType<typeof setInterval> | null = null;
  if (autoStartStreaming) {
    simulator.start();
    providers.startPolling(30_000);
    metricsBroadcastTimer = setInterval(() => {
      pubsub.publish('METRICS_UPDATED', football.getStreamMetrics());
    }, 2500);
  }

  const schema = makeExecutableSchema({
    typeDefs,
    resolvers: createResolvers(football, users),
  });

  const app = express();
  const httpServer = http.createServer(app);

  // WebSocket server for GraphQL subscriptions (graphql-ws)
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql',
  });

  const wsCleanup = useServer(
    {
      schema,
      context: async (): Promise<GraphQLContext> => ({ football, users }),
    },
    wsServer as unknown as Parameters<typeof useServer>[1],
  );

  const apolloServer = new ApolloServer<GraphQLContext>({
    schema,
    introspection: true,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              try {
                await wsCleanup.dispose();
              } catch {
                // Already closed during explicit stop()
              }
            },
          };
        },
      },
    ],
  });

  await apolloServer.start();

  app.use(
    cors({
      origin:
        env.corsOrigin === '*'
          ? true
          : [env.corsOrigin, 'http://localhost:3000', 'http://localhost:5173'],
      credentials: true,
    }),
  );
  app.use(express.json());

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const hasClientDist = fs.existsSync(path.join(clientDistDir, 'index.html'));

  // Live developer status & streaming telemetry console (at /backend in production, or / in dev-API mode)
  app.get(hasClientDist ? '/backend' : '/', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>GoalMate v2 — Live Streaming Backend Console</title>
  <style>
    :root { color-scheme: dark; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; margin: 0; padding: 28px 24px; background: #0e1114; color: #f3f4f6; }
    .wrap { max-width: 960px; margin: 0 auto; }
    header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
    h1 { font-size: 24px; margin: 0; letter-spacing: -0.02em; }
    .sub { color: #9ca3af; margin: 4px 0 0; font-size: 14px; }
    .actions { display: flex; gap: 8px; }
    button { background: #161a1f; color: #f3f4f6; border: 1px solid #2d3540; border-radius: 7px; padding: 8px 12px; font-size: 13px; cursor: pointer; }
    button:hover { border-color: #10b981; color: #34d399; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin-bottom: 20px; }
    .card { background: #161a1f; border: 1px solid #262c34; border-radius: 10px; padding: 14px; }
    .k { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #9ca3af; }
    .v { font-size: 19px; font-weight: 600; margin-top: 4px; color: #10b981; font-variant-numeric: tabular-nums; }
    .matches { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; margin-bottom: 24px; }
    .m { background: #161a1f; border: 1px solid #262c34; border-radius: 8px; padding: 11px 14px; font-size: 13px; }
    .m-top { display: flex; justify-content: space-between; color: #9ca3af; font-size: 11px; margin-bottom: 6px; }
    .m-row { display: flex; justify-content: space-between; font-weight: 500; padding: 2px 0; font-variant-numeric: tabular-nums; }
    .live { color: #10b981; font-weight: 600; }
    .links { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 8px; }
    a { display: flex; justify-content: space-between; align-items: center; padding: 11px 14px; background: #161a1f; border: 1px solid #262c34; border-radius: 8px; color: #f3f4f6; text-decoration: none; font-size: 13px; }
    a:hover { border-color: #10b981; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #34d399; font-size: 12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>GoalMate v2 — Live Streaming Backend</h1>
        <p class="sub">Apollo Server 4 · graphql-ws · Kafka/Redpanda Pipeline · ESPN + football-data.org + 24-Match Simulator</p>
      </div>
      <div class="actions">
        <button id="btn-goal">Trigger Demo Goal</button>
        <button id="btn-speed">Speed: 1x</button>
      </div>
    </header>
    <div class="grid" id="metrics"></div>
    <div class="matches" id="matches"></div>
    <div class="links">
      <a href="/graphql"><span>Apollo Sandbox</span><code>/graphql</code></a>
      <a href="/api/health"><span>Health Probe</span><code>GET /api/health</code></a>
      <a href="/api/metrics"><span>Stream Metrics JSON</span><code>GET /api/metrics</code></a>
      <a href="/api/matches"><span>Live Matches JSON</span><code>GET /api/matches</code></a>
      <a href="/api/leagues/39/standings"><span>EPL Standings</span><code>GET /api/leagues/39/standings</code></a>
    </div>
  </div>
  <script>
    let speed = 1;
    async function refresh() {
      const [mRes, gRes] = await Promise.all([fetch('/api/metrics'), fetch('/api/matches')]);
      const m = await mRes.json();
      const g = await gRes.json();
      document.getElementById('metrics').innerHTML = [
        ['Transport', m.transport],
        ['Data Mode', m.dataMode],
        ['Active / Live', m.activeMatches + ' / ' + m.liveMatches],
        ['Broker Latency p95', m.latency.p95Ms.toFixed(2) + ' ms'],
        ['Events Consumed', m.eventsConsumed + ' (' + m.eventsPerSec + '/s)'],
      ].map(([k, v]) => '<div class="card"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>').join('');
      document.getElementById('matches').innerHTML = g.matches.slice(0, 12).map(x =>
        '<div class="m"><div class="m-top"><span>' + x.leagueName + ' · ' + x.source + '</span><span class="live">' + (x.status === 'LIVE' ? x.minute + "'" : x.status) + '</span></div>' +
        '<div class="m-row"><span>' + x.homeTeam.shortName + '</span><span>' + x.homeScore + '</span></div>' +
        '<div class="m-row"><span>' + x.awayTeam.shortName + '</span><span>' + x.awayScore + '</span></div></div>'
      ).join('');
    }
    document.getElementById('btn-goal').onclick = async () => {
      await fetch('/api/simulator/goal', { method: 'POST', headers: {'Content-Type':'application/json'}, body: '{}' });
      refresh();
    };
    document.getElementById('btn-speed').onclick = async (e) => {
      speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
      e.target.textContent = 'Speed: ' + speed + 'x';
      await fetch('/api/simulator/control', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ speedMultiplier: speed }) });
    };
    refresh();
    setInterval(refresh, 1500);
  </script>
</body>
</html>`);
  });

  app.use('/api/v3', createV3Router(espnGlobal, users, followsStore, playerPhotos, verifyFirebaseToken));
  app.use('/api', createRestRouter(football));

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async (): Promise<GraphQLContext> => ({ football, users }),
    }),
  );

  // In production / Cloud Run, serve the built Vite client from the same origin
  if (hasClientDist) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/graphql') || req.path === '/backend') {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  let isListening = false;

  const start = async (port = env.port) => {
    await new Promise<void>((resolve) => {
      httpServer.listen(port, () => {
        isListening = true;
        resolve();
      });
    });
    const addr = httpServer.address();
    const actualPort = typeof addr === 'object' && addr ? addr.port : port;
    return {
      port: actualPort,
      url: `http://localhost:${actualPort}`,
      wsUrl: `ws://localhost:${actualPort}/graphql`,
    };
  };

  let wsDisposed = false;
  const disposeWsOnce = async () => {
    if (wsDisposed) return;
    wsDisposed = true;
    await wsCleanup.dispose();
  };

  const stop = async () => {
    simulator.stop();
    providers.stopPolling();
    if (metricsBroadcastTimer) {
      clearInterval(metricsBroadcastTimer);
      metricsBroadcastTimer = null;
    }
    unsubscribeStream();
    await eventStream.close();
    await disposeWsOnce();
    await apolloServer.stop();
    if (isListening && httpServer.listening) {
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
      isListening = false;
    }
    await cache.close();
    await users.close();
  };

  return {
    app,
    httpServer,
    apolloServer,
    football,
    espnGlobal,
    eventStream,
    simulator,
    providers,
    cache,
    users,
    env,
    start,
    stop,
  };
}
