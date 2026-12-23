import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient, type Client } from 'graphql-ws';

export type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'http-fallback';

type StatusListener = (state: WsConnectionState) => void;
const statusListeners = new Set<StatusListener>();
let currentWsState: WsConnectionState = 'connecting';

function emitWsStatus(state: WsConnectionState): void {
  currentWsState = state;
  for (const listener of statusListeners) {
    listener(state);
  }
}

export function subscribeWsConnectionState(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(currentWsState);
  return () => {
    statusListeners.delete(listener);
  };
}

function resolveHttpUri(): string {
  const configured = import.meta.env.VITE_GRAPHQL_HTTP_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  // Always use a relative path in the browser so Vite proxy and reverse-proxied previews work seamlessly
  if (typeof window !== 'undefined') {
    return '/graphql';
  }
  return 'http://localhost:4000/graphql';
}

function resolveWsUri(): string | null {
  const configured = import.meta.env.VITE_GRAPHQL_WS_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  if (typeof window !== 'undefined') {
    if (!window.location.host || window.location.origin === 'null') {
      return null;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/graphql`;
  }
  return 'ws://localhost:4000/graphql';
}

const httpLink = new HttpLink({
  uri: resolveHttpUri(),
});

function createSafeWsLink(): GraphQLWsLink | null {
  const wsUri = resolveWsUri();
  if (!wsUri || typeof WebSocket === 'undefined') {
    emitWsStatus('http-fallback');
    return null;
  }

  try {
    let failures = 0;
    const wsClient: Client = createClient({
      url: wsUri,
      retryAttempts: 5,
      shouldRetry: () => failures < 5,
      on: {
        connecting: () => emitWsStatus('connecting'),
        connected: () => {
          failures = 0;
          emitWsStatus('connected');
        },
        closed: () => {
          failures += 1;
          emitWsStatus(failures >= 3 ? 'http-fallback' : 'reconnecting');
        },
        error: () => {
          failures += 1;
          emitWsStatus(failures >= 3 ? 'http-fallback' : 'reconnecting');
        },
      },
    });
    return new GraphQLWsLink(wsClient);
  } catch {
    emitWsStatus('http-fallback');
    return null;
  }
}

const wsLink = createSafeWsLink();

const link = wsLink
  ? split(
      ({ query }) => {
        const definition = getMainDefinition(query);
        return definition.kind === 'OperationDefinition' && definition.operation === 'subscription';
      },
      wsLink,
      httpLink,
    )
  : httpLink;

export const apolloClient = new ApolloClient({
  link,
  cache: new InMemoryCache(),
});
