import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { WsConnectionState } from '../../graphql/client';
import type { StreamMetrics } from '../../types/football';

export interface TelemetryState {
  wsStatus: WsConnectionState;
  serverMetrics: StreamMetrics | null;
  clientLatencySamplesMs: number[];
  clientP50Ms: number;
  clientP95Ms: number;
  lastLatencyMs: number;
  wsEventsReceived: number;
}

const initialState: TelemetryState = {
  wsStatus: 'connecting',
  serverMetrics: null,
  clientLatencySamplesMs: [],
  clientP50Ms: 0,
  clientP95Ms: 0,
  lastLatencyMs: 0,
  wsEventsReceived: 0,
};

const MAX_SAMPLES = 100;

function computePercentiles(samples: number[]): { p50: number; p95: number } {
  if (samples.length === 0) return { p50: 0, p95: 0 };
  const sorted = [...samples].sort((a, b) => a - b);
  const p50 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.5))];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return { p50: Number(p50.toFixed(1)), p95: Number(p95.toFixed(1)) };
}

const telemetrySlice = createSlice({
  name: 'telemetry',
  initialState,
  reducers: {
    setWsStatus(state, action: PayloadAction<WsConnectionState>) {
      state.wsStatus = action.payload;
    },
    setServerMetrics(state, action: PayloadAction<StreamMetrics>) {
      state.serverMetrics = action.payload;
    },
    recordClientReconciliation(
      state,
      action: PayloadAction<{ emittedAtMs: number; receivedAtMs: number; brokerLatencyMs: number }>,
    ) {
      // Guard against browser/server clock skew by bounding lower floor to broker latency
      const rawDelta = action.payload.receivedAtMs - action.payload.emittedAtMs;
      const measured =
        rawDelta >= 0 && rawDelta < 5000
          ? Math.max(action.payload.brokerLatencyMs, rawDelta)
          : Math.max(1, action.payload.brokerLatencyMs + 2);

      const safeLatency = Number(measured.toFixed(1));
      state.lastLatencyMs = safeLatency;
      state.wsEventsReceived += 1;
      state.clientLatencySamplesMs.push(safeLatency);
      if (state.clientLatencySamplesMs.length > MAX_SAMPLES) {
        state.clientLatencySamplesMs.shift();
      }
      const { p50, p95 } = computePercentiles(state.clientLatencySamplesMs);
      state.clientP50Ms = p50;
      state.clientP95Ms = p95;
    },
  },
});

export const { setWsStatus, setServerMetrics, recordClientReconciliation } = telemetrySlice.actions;
export default telemetrySlice.reducer;
