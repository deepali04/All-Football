import { useQuery, useSubscription } from '@apollo/client';
import { useEffect, useRef } from 'react';
import { advancePreviewMatch, createPreviewBootstrap } from '../data/previewFallback';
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
  setPreviewFallbackActive,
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
  const previewFallbackActive = useAppSelector((s) => s.telemetry.previewFallbackActive);
  const entities = useAppSelector((s) => s.matches.entities);
  const serverMetrics = useAppSelector((s) => s.telemetry.serverMetrics);
  const entitiesRef = useRef(entities);
  const metricsRef = useRef(serverMetrics);
  entitiesRef.current = entities;
  metricsRef.current = serverMetrics;

  const { data, loading, error, refetch } = useQuery<BootstrapResponse>(GET_BOOTSTRAP_DATA, {
    variables: { userId: activeUserId },
    fetchPolicy: 'network-only',
    skip: previewFallbackActive,
    pollInterval: !previewFallbackActive && wsStatus !== 'connected' ? 2500 : 0,
  });

  useEffect(() => {
    const unsubscribe = subscribeWsConnectionState((state) => {
      dispatch(setWsStatus(state));
    });
    return unsubscribe;
  }, [dispatch]);

  // Hydrate from real Apollo Server 4 backend whenever reachable
  useEffect(() => {
    if (!data) return;
    dispatch(setPreviewFallbackActive(false));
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

  // Activate sandbox preview engine automatically if embedded preview blocks direct fetch()
  useEffect(() => {
    if (!error || previewFallbackActive) return;
    const msg = error.message.toLowerCase();
    if (
      msg.includes('sandbox preview') ||
      msg.includes('direct network access') ||
      msg.includes('failed to fetch')
    ) {
      const seed = createPreviewBootstrap();
      dispatch(setPreviewFallbackActive(true));
      dispatch(hydrateMatchesAndLeagues({ leagues: seed.leagues, matches: seed.matches }));
      dispatch(setServerMetrics(seed.metrics));
      dispatch(setUserProfile(seed.profile));
    }
  }, [error, previewFallbackActive, dispatch]);

  // Run lightweight client-side tick loop ONLY when sandbox preview fallback is active
  useEffect(() => {
    if (!previewFallbackActive) return;
    let cursor = 0;
    const timer = window.setInterval(() => {
      const currentMetrics = metricsRef.current;
      if (currentMetrics?.simulatorPaused) return;
      const list = Object.values(entitiesRef.current);
      if (list.length === 0) return;

      const batchSize = 3;
      const startPerf = performance.now();
      for (let i = 0; i < batchSize; i++) {
        const m = list[(cursor + i) % list.length];
        const emittedAtMs = Date.now();
        const { next, event } = advancePreviewMatch(m);
        dispatch(
          matchPatchReceived({
            match: next,
            latestEvent: event,
            receivedAtMs: emittedAtMs + Math.max(1, Math.round(performance.now() - startPerf)),
          }),
        );
        dispatch(
          recordClientReconciliation({
            emittedAtMs,
            receivedAtMs: emittedAtMs + Math.max(1.2, Number((performance.now() - startPerf + 1.2).toFixed(1))),
            brokerLatencyMs: 1.1,
          }),
        );
      }
      cursor = (cursor + batchSize) % list.length;
    }, 1800);

    return () => window.clearInterval(timer);
  }, [previewFallbackActive, dispatch]);

  useSubscription<{ matchUpdated: MatchUpdateEnvelope }>(MATCH_UPDATED_SUBSCRIPTION, {
    skip: previewFallbackActive || wsStatus === 'http-fallback',
    fetchPolicy: 'no-cache',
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
    skip: previewFallbackActive || wsStatus === 'http-fallback',
    fetchPolicy: 'no-cache',
    onData: ({ data: subResult }) => {
      const metrics = subResult.data?.streamMetricsUpdated;
      if (!metrics) return;
      dispatch(setServerMetrics(metrics));
    },
  });

  return {
    loading: previewFallbackActive ? false : loading,
    error: previewFallbackActive ? null : (error?.message ?? null),
    refetch: () => {
      void refetch();
    },
  };
}
