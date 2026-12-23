import dotenv from 'dotenv';

dotenv.config();

export type DataMode = 'hybrid' | 'live-api' | 'simulator';

export interface ServerEnv {
  port: number;
  corsOrigin: string;
  dataMode: DataMode;
  footballDataApiKey: string;
  rapidApiKey: string;
  rapidApiHost: string;
  kafkaBrokers: string[];
  kafkaTopic: string;
  redisUrl: string;
  mongodbUri: string;
  mongodbDb: string;
  simulatorTickMs: number;
  simulatorMatchCount: number;
}

function parseDataMode(value: string | undefined): DataMode {
  if (value === 'live-api' || value === 'simulator' || value === 'hybrid') {
    return value;
  }
  return 'hybrid';
}

export function loadEnv(): ServerEnv {
  const brokersRaw = (process.env.KAFKA_BROKERS ?? '').trim();
  const kafkaBrokers = brokersRaw
    ? brokersRaw.split(',').map((b) => b.trim()).filter(Boolean)
    : [];

  return {
    port: Number(process.env.PORT || 4000),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    dataMode: parseDataMode(process.env.DATA_MODE),
    footballDataApiKey: (process.env.FOOTBALL_DATA_API_KEY ?? '').trim(),
    rapidApiKey: (process.env.RAPIDAPI_KEY ?? '').trim(),
    rapidApiHost: (process.env.RAPIDAPI_HOST ?? 'api-football-v1.p.rapidapi.com').trim(),
    kafkaBrokers,
    kafkaTopic: (process.env.KAFKA_TOPIC ?? 'football.match.events').trim(),
    redisUrl: (process.env.REDIS_URL ?? '').trim(),
    mongodbUri: (process.env.MONGODB_URI ?? '').trim(),
    mongodbDb: (process.env.MONGODB_DB ?? 'all_football').trim(),
    simulatorTickMs: Math.max(400, Number(process.env.SIMULATOR_TICK_MS || 1800)),
    simulatorMatchCount: Math.max(20, Number(process.env.SIMULATOR_MATCH_COUNT || 24)),
  };
}
