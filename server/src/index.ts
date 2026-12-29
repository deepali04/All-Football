import { createAppServer } from './app.js';

async function main() {
  const server = await createAppServer();
  const { url, wsUrl } = await server.start();

  console.log(`[goalmate-server] Ready at ${url}`);
  console.log(`[goalmate-server] GraphQL HTTP: ${url}/graphql`);
  console.log(`[goalmate-server] GraphQL WS:   ${wsUrl}`);
  console.log(`[goalmate-server] REST Health:  ${url}/api/health`);

  const shutdown = async (signal: string) => {
    console.log(`[goalmate-server] Received ${signal}, shutting down gracefully...`);
    await server.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[goalmate-server] Fatal startup error:', err);
  process.exit(1);
});
