import { useQuery, useSubscription } from '@apollo/client';
import { useEffect } from 'react';
import { subscribeWsConnectionState } from '../graphql/client';
import {
  GET_BOOTSTRAP_DATA,
  MATCH_UPDATED_SUBSCRIPTION,
  STREAM_METRICS_SUBSCRIPTION,
} from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { hydrateMatchesAndLeagues, matchPatchReceived } from '../store/slices/matchesSlice';
import {
  recordClientReconciliation,
  setServerMetrics,
  setWsStatus,
} from '../store/slices/telemetrySlice';
import { setPredictions, setUserProfile } from '../store/slices/userSlice';
import type {
  League,
  LiveMatch,
  MatchUpdateEnvelope,
  Prediction,
  StreamMetrics,
  UserProfile,
} from '../types/football';

interface BootstrapResponse {
  leagues: League[];
  liveMatches: LiveMatch[];
  streamMetrics: StreamMetrics;
  userProfile: UserProfile;
  predictions: Prediction[];
}

export function useRealtimeBridge(): { loading: boolean; error: string | null; refetch: () => void } {
  const dispatch = useAppDispatch();
  const activeUserId = useAppSelector((s) => s.user.activeUserId);
  const wsStatus = useAppSelector((s) => s.telemetry.wsStatus);

  // Use WS push when connected; gracefully fall back to 2s HTTP polling in HTTP-only preview proxies
  const { data, loading, error, refetch } = useQuery<BootstrapResponse>(GET_BOOTSTRAP_DATA, {
    variables: { userId: activeUserId },
    fetchPolicy: 'network-only',
    pollInterval: wsStatus === 'connected' ? 0 : 2000,
  });

  useEffect(() => {
    const unsubscribe = subscribeWsConnectionState((state) => {
      dispatch(setWsStatus(state));
    });
    return unsubscribe;
  }, [dispatch]);

  useEffect(() => {
    if (!data) return;
    dispatch(
      hydrateMatchesAndLeagues({
        leagues: data.leagues,
        matches: data.liveMatches,
      }),
    );
    dispatch(setServerMetrics(data.streamMetrics));
    dispatch(setUserProfile(data.userProfile));
    dispatch(setPredictions(data.predictions));
  }, [data, dispatch]);

  useSubscription<{ matchUpdated: MatchUpdateEnvelope }>(MATCH_UPDATED_SUBSCRIPTION, {
    skip: wsStatus === 'http-fallback',
    onData: ({ data: subResult }) => {
      const envelope = subResult.data?.matchUpdated;
      if (!envelope) return;
      const receivedAtMs = Date.now();
      dispatch(
        matchPatchReceived({
          match: envelope.match,
          latestEvent: envelope.latestEvent,
          receivedAtMs,
        }),
      );
      dispatch(
        recordClientReconciliation({
          emittedAtMs: envelope.emittedAtMs,
          receivedAtMs,
          brokerLatencyMs: envelope.brokerLatencyMs,
        }),
      );
    },
  });

  useSubscription<{ streamMetricsUpdated: StreamMetrics }>(STREAM_METRICS_SUBSCRIPTION, {
    skip: wsStatus === 'http-fallback',
    onData: ({ data: subResult }) => {
      const metrics = subResult.data?.streamMetricsUpdated;
      if (!metrics) return;
      dispatch(setServerMetrics(metrics));
    },
  });

  return {
    loading,
    error: error?.message ?? null,
    refetch: () => {
      void refetch();
    },
  };
}
