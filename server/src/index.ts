import { createAppServer } from './app.js';

async function main() {
  const server = await createAppServer();
  const { url, wsUrl } = await server.start();

  console.log(`[all-football-server] Ready at ${url}`);
  console.log(`[all-football-server] GraphQL HTTP: ${url}/graphql`);
  console.log(`[all-football-server] GraphQL WS:   ${wsUrl}`);
  console.log(`[all-football-server] REST Health:  ${url}/api/health`);

  const shutdown = async (signal: string) => {
    console.log(`[all-football-server] Received ${signal}, shutting down gracefully...`);
    await server.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[all-football-server] Fatal startup error:', err);
  process.exit(1);
});
