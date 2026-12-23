import http from 'node:http';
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
import { createRestRouter } from './rest/routes.js';

export interface AppServerInstance {
  app: Express;
  httpServer: http.Server;
  apolloServer: ApolloServer<GraphQLContext>;
  football: FootballService;
  cache: ICacheAdapter;
  users: IUserRepository;
  env: ServerEnv;
  start: (port?: number) => Promise<{ port: number; url: string; wsUrl: string }>;
  stop: () => Promise<void>;
}

export async function createAppServer(overrides?: Partial<ServerEnv>): Promise<AppServerInstance> {
  const env: ServerEnv = { ...loadEnv(), ...overrides };

  const cache = await createCacheAdapter(env.redisUrl);
  const users = await createUserRepository(env.mongodbUri, env.mongodbDb);
  const pubsub = new TypedPubSub<PubSubEvents>();
  const football = new FootballService(cache, users, pubsub, env.dataMode);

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
              await wsCleanup.dispose();
            },
          };
        },
      },
    ],
  });

  await apolloServer.start();

  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : [env.corsOrigin, 'http://localhost:3000', 'http://localhost:5173'],
      credentials: true,
    }),
  );
  app.use(express.json());

  // Clean developer landing page on / for side-by-side local inspection
  app.get('/', (_req, res) => {
    const metrics = football.getStreamMetrics();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>All-Football v2 API — Apollo Server 4 + graphql-ws</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; margin: 0; padding: 36px 24px; background: #0e1114; color: #f3f4f6; }
    .wrap { max-width: 820px; margin: 0 auto; }
    h1 { font-size: 26px; margin: 0 0 8px; letter-spacing: -0.02em; }
    .sub { color: #9ca3af; margin: 0 0 24px; font-size: 15px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .card { background: #161a1f; border: 1px solid #262c34; border-radius: 10px; padding: 16px; }
    .k { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #9ca3af; }
    .v { font-size: 20px; font-weight: 600; margin-top: 4px; color: #10b981; font-variant-numeric: tabular-nums; }
    .links { display: flex; flex-direction: column; gap: 10px; }
    a { display: flex; justify-content: space-between; align-items: center; padding: 13px 16px; background: #161a1f; border: 1px solid #262c34; border-radius: 8px; color: #f3f4f6; text-decoration: none; font-size: 14px; }
    a:hover { border-color: #10b981; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #34d399; font-size: 13px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>All-Football v2 Backend API</h1>
    <p class="sub">Apollo Server 4 · GraphQL WebSocket Subscriptions (graphql-ws) · Express REST · Strict TypeScript</p>
    <div class="grid">
      <div class="card"><div class="k">Active Matches</div><div class="v">${metrics.activeMatches} (${metrics.liveMatches} Live)</div></div>
      <div class="card"><div class="k">Data Mode</div><div class="v">${metrics.dataMode}</div></div>
      <div class="card"><div class="k">Cache / DB</div><div class="v">${metrics.cacheBackend} / ${metrics.persistenceBackend}</div></div>
    </div>
    <div class="links">
      <a href="/graphql"><span>GraphQL Endpoint &amp; Apollo Sandbox</span><code>/graphql (HTTP + WS)</code></a>
      <a href="/api/health"><span>Health &amp; Adapter Status</span><code>GET /api/health</code></a>
      <a href="/api/metrics"><span>Real-Time Streaming Metrics</span><code>GET /api/metrics</code></a>
      <a href="/api/matches"><span>24 Concurrent European Matches</span><code>GET /api/matches</code></a>
      <a href="/api/leagues"><span>Supported Competitions (6 Leagues)</span><code>GET /api/leagues</code></a>
      <a href="/api/leagues/39/standings"><span>Premier League Standings</span><code>GET /api/leagues/39/standings</code></a>
    </div>
  </div>
</body>
</html>`);
  });

  app.use('/api', createRestRouter(football));

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async (): Promise<GraphQLContext> => ({ football, users }),
    }),
  );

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

  const stop = async () => {
    await apolloServer.stop();
    await wsCleanup.dispose();
    if (isListening) {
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
    cache,
    users,
    env,
    start,
    stop,
  };
}
