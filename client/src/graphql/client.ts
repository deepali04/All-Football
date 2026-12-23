import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient, type Client } from 'graphql-ws';

export type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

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
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/graphql`;
  }
  return 'http://localhost:4000/graphql';
}

function resolveWsUri(): string {
  const configured = import.meta.env.VITE_GRAPHQL_WS_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/graphql`;
  }
  return 'ws://localhost:4000/graphql';
}

const httpLink = new HttpLink({
  uri: resolveHttpUri(),
});

const wsClient: Client = createClient({
  url: resolveWsUri(),
  retryAttempts: Infinity,
  shouldRetry: () => true,
  on: {
    connecting: () => emitWsStatus('connecting'),
    connected: () => emitWsStatus('connected'),
    closed: () => emitWsStatus('reconnecting'),
    error: () => emitWsStatus('reconnecting'),
  },
});

const wsLink = new GraphQLWsLink(wsClient);

const splitLink = split(
  ({ query }) => {
    const definition = getMainDefinition(query);
    return definition.kind === 'OperationDefinition' && definition.operation === 'subscription';
  },
  wsLink,
  httpLink,
);

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache(),
});
