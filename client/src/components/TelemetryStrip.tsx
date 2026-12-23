import { useApolloClient, useMutation } from '@apollo/client';
import { FastForward, Pause, Play, Zap } from 'lucide-react';
import {
  GET_BOOTSTRAP_DATA,
  SET_DATA_MODE,
  SET_SIMULATOR_CONFIG,
  TRIGGER_DEMO_GOAL,
} from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { hydrateMatchesAndLeagues, matchPatchReceived } from '../store/slices/matchesSlice';
import { setServerMetrics } from '../store/slices/telemetrySlice';
import type { League, LiveMatch, StreamMetrics } from '../types/football';

export function TelemetryStrip() {
  const dispatch = useAppDispatch();
  const apolloClient = useApolloClient();
  const telemetry = useAppSelector((s) => s.telemetry);
  const entities = useAppSelector((s) => s.matches.entities);
  const activeUserId = useAppSelector((s) => s.user.activeUserId);
  const [setDataModeMutation] = useMutation<{ setDataMode: StreamMetrics }>(SET_DATA_MODE);
  const [setSimConfigMutation] = useMutation<{ setSimulatorConfig: StreamMetrics }>(
    SET_SIMULATOR_CONFIG,
  );
  const [triggerGoalMutation] = useMutation(TRIGGER_DEMO_GOAL);

  const metrics = telemetry.serverMetrics;
  const activeMode = metrics?.dataMode ?? 'hybrid';
  const paused = metrics?.simulatorPaused ?? false;
  const speed = metrics?.simulatorSpeed ?? 1;

  const p50 = telemetry.clientP50Ms > 0 ? telemetry.clientP50Ms : (metrics?.latency.p50Ms ?? 0);
  const p95 = telemetry.clientP95Ms > 0 ? telemetry.clientP95Ms : (metrics?.latency.p95Ms ?? 0);

  const handleModeChange = async (mode: 'hybrid' | 'live_api' | 'simulator') => {
    if (telemetry.previewFallbackActive) {
      if (metrics) {
        dispatch(
          setServerMetrics({
            ...metrics,
            dataMode: mode === 'live_api' ? 'live-api' : mode,
          }),
        );
      }
      return;
    }
    const res = await setDataModeMutation({ variables: { mode } });
    if (res.data?.setDataMode) {
      dispatch(setServerMetrics(res.data.setDataMode));
      const refreshed = await apolloClient.query<{ leagues: League[]; liveMatches: LiveMatch[]; streamMetrics: StreamMetrics }>({
        query: GET_BOOTSTRAP_DATA,
        variables: { userId: activeUserId },
        fetchPolicy: 'network-only',
      });
      if (refreshed.data) {
        dispatch(
          hydrateMatchesAndLeagues({
            leagues: refreshed.data.leagues,
            matches: refreshed.data.liveMatches,
          }),
        );
        dispatch(setServerMetrics(refreshed.data.streamMetrics));
      }
    }
  };

  const handleTogglePause = async () => {
    if (telemetry.previewFallbackActive) {
      if (metrics) {
        dispatch(setServerMetrics({ ...metrics, simulatorPaused: !paused }));
      }
      return;
    }
    const res = await setSimConfigMutation({ variables: { paused: !paused } });
    if (res.data?.setSimulatorConfig) {
      dispatch(setServerMetrics(res.data.setSimulatorConfig));
    }
  };

  const handleCycleSpeed = async () => {
    const nextSpeed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    if (telemetry.previewFallbackActive) {
      if (metrics) {
        dispatch(setServerMetrics({ ...metrics, simulatorSpeed: nextSpeed }));
      }
      return;
    }
    const res = await setSimConfigMutation({ variables: { speedMultiplier: nextSpeed } });
    if (res.data?.setSimulatorConfig) {
      dispatch(setServerMetrics(res.data.setSimulatorConfig));
    }
  };

  const handleTriggerGoal = async () => {
    if (telemetry.previewFallbackActive) {
      const liveMatch = Object.values(entities).find((m) => m.status === 'LIVE');
      if (!liveMatch) return;
      const now = Date.now();
      const updated = {
        ...liveMatch,
        homeScore: liveMatch.homeScore + 1,
        stats: {
          ...liveMatch.stats,
          homeShots: liveMatch.stats.homeShots + 1,
          homeShotsOnTarget: liveMatch.stats.homeShotsOnTarget + 1,
          homeXg: Number((liveMatch.stats.homeXg + 0.36).toFixed(2)),
        },
        events: [
          ...liveMatch.events,
          {
            id: `goal-${now}`,
            matchId: liveMatch.id,
            minute: liveMatch.minute,
            type: 'GOAL' as const,
            side: 'HOME' as const,
            teamId: liveMatch.homeTeam.id,
            playerName: `${liveMatch.homeTeam.shortName} #9`,
            detail: `Goal! Emphatic strike for ${liveMatch.homeTeam.shortName}`,
            emittedAtMs: now,
          },
        ],
        updatedAtMs: now,
      };
      dispatch(
        matchPatchReceived({
          match: updated,
          latestEvent: updated.events[updated.events.length - 1],
          receivedAtMs: now,
        }),
      );
      return;
    }
    await triggerGoalMutation({ variables: {} });
  };

  return (
    <section className="telemetry-strip" aria-label="Real-time Streaming Telemetry">
      <div className="telemetry-metrics">
        <div className="metric-item">
          <span className="metric-label">Pipeline</span>
          <span className="metric-value mono">
            {telemetry.previewFallbackActive
              ? 'PREVIEW SIM'
              : `${metrics?.transport ?? 'IN_MEMORY'} → WS`}
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">Concurrent</span>
          <span className="metric-value mono">
            {metrics?.liveMatches ?? 0} Live / {metrics?.activeMatches ?? 0} Total
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">UI Latency (p50 / p95)</span>
          <span className={`metric-value mono ${p95 < 100 ? 'good' : ''}`}>
            {p50.toFixed(1)}ms / {p95.toFixed(1)}ms
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">Stream Updates</span>
          <span className="metric-value mono">
            {telemetry.wsEventsReceived} frames · {metrics?.eventsPerSec ?? 0}/s
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">Sources</span>
          <span className="metric-value mono" style={{ fontSize: 12 }}>
            {(metrics?.activeProviders ?? ['SIMULATOR']).join(' + ')}
          </span>
        </div>
      </div>

      <div className="telemetry-controls">
        <div className="pill-group" role="group" aria-label="Data Mode">
          {(
            [
              ['hybrid', 'Hybrid'],
              ['live_api', 'Live API'],
              ['simulator', 'Sim 24'],
            ] as const
          ).map(([val, label]) => {
            const isSelected =
              (val === 'live_api' && activeMode === 'live-api') || activeMode === val;
            return (
              <button
                key={val}
                type="button"
                className={`btn sm ${isSelected ? 'active' : ''}`}
                onClick={() => void handleModeChange(val)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          id="sim-pause-btn"
          type="button"
          className="btn sm"
          onClick={() => void handleTogglePause()}
          title={paused ? 'Resume live ticks' : 'Pause live ticks'}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          id="sim-speed-btn"
          type="button"
          className="btn sm mono"
          onClick={() => void handleCycleSpeed()}
          title="Cycle simulation pace"
        >
          <FastForward size={13} />
          <span>{speed}x</span>
        </button>

        <button
          id="trigger-goal-btn"
          type="button"
          className="btn sm primary"
          onClick={() => void handleTriggerGoal()}
          title="Emit a live goal event through the streaming pipeline"
        >
          <Zap size={13} />
          <span>Sim Goal</span>
        </button>
      </div>
    </section>
  );
}
