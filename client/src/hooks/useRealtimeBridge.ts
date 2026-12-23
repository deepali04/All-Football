import { useQuery, useSubscription } from '@apollo/client';
import { useCallback, useEffect, useRef } from 'react';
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
  const hydrated = useAppSelector((s) => s.matches.hydrated);
  const entities = useAppSelector((s) => s.matches.entities);
  const serverMetrics = useAppSelector((s) => s.telemetry.serverMetrics);
  const entitiesRef = useRef(entities);
  const metricsRef = useRef(serverMetrics);
  entitiesRef.current = entities;
  metricsRef.current = serverMetrics;

  const activatePreviewFallback = useCallback(() => {
    const seed = createPreviewBootstrap();
    dispatch(setPreviewFallbackActive(true));
    dispatch(hydrateMatchesAndLeagues({ leagues: seed.leagues, matches: seed.matches }));
    dispatch(setServerMetrics(seed.metrics));
    dispatch(setUserProfile(seed.profile));
  }, [dispatch]);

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

  // If GraphQL POST fails (e.g. sandboxed preview or proxy restriction), try GET /api/* first, then activate in-browser preview engine
  useEffect(() => {
    if (!error || hydrated || previewFallbackActive) return;
    let cancelled = false;

    const tryRestOrFallback = async () => {
      try {
        const [leaguesRes, matchesRes, metricsRes] = await Promise.all([
          fetch('/api/leagues'),
          fetch('/api/matches'),
          fetch('/api/metrics'),
        ]);
        if (!leaguesRes.ok || !matchesRes.ok || !metricsRes.ok) {
          throw new Error('REST endpoints unavailable');
        }
        const [leaguesJson, matchesJson, metricsJson] = (await Promise.all([
          leaguesRes.json(),
          matchesRes.json(),
          metricsRes.json(),
        ])) as [{ leagues: League[] }, { matches: LiveMatch[] }, StreamMetrics];

        if (cancelled) return;
        dispatch(hydrateMatchesAndLeagues({ leagues: leaguesJson.leagues, matches: matchesJson.matches }));
        dispatch(setServerMetrics(metricsJson));
        dispatch(setUserProfile(createPreviewBootstrap().profile));
      } catch {
        if (!cancelled) {
          activatePreviewFallback();
        }
      }
    };

    void tryRestOrFallback();
    return () => {
      cancelled = true;
    };
  }, [error, hydrated, previewFallbackActive, dispatch, activatePreviewFallback]);

  // Safety net: if initial load hangs > 3s without hydrating (e.g. blocked preview frame), hydrate preview engine immediately
  useEffect(() => {
    if (hydrated || previewFallbackActive) return;
    const timer = window.setTimeout(() => {
      activatePreviewFallback();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [hydrated, previewFallbackActive, activatePreviewFallback]);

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
    error: previewFallbackActive || hydrated ? null : (error?.message ?? null),
    refetch: () => {
      void refetch();
    },
  };
}
