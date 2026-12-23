import { Router } from 'express';
import type { DataMode } from '../config/env.js';
import type { FootballService } from '../data/footballService.js';
import type { MatchStatus } from '../types/football.js';

export function createRestRouter(football: FootballService): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const metrics = football.getStreamMetrics();
    res.json({
      status: 'ok',
      service: 'all-football-server',
      version: '2.0.0',
      uptimeSeconds: football.getUptimeSeconds(),
      dataMode: metrics.dataMode,
      transport: metrics.transport,
      cacheBackend: metrics.cacheBackend,
      persistenceBackend: metrics.persistenceBackend,
      activeMatches: metrics.activeMatches,
      liveMatches: metrics.liveMatches,
      timestampIso: new Date().toISOString(),
    });
  });

  router.get('/metrics', (_req, res) => {
    res.json(football.getStreamMetrics());
  });

  router.get('/matches', (req, res) => {
    const leagueId = req.query.leagueId ? Number(req.query.leagueId) : undefined;
    const status = typeof req.query.status === 'string' ? (req.query.status as MatchStatus) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const matches = football.getMatches({
      leagueId: Number.isFinite(leagueId) ? leagueId : undefined,
      status,
      search,
    });
    res.json({ count: matches.length, matches });
  });

  router.get('/matches/:id', (req, res) => {
    const match = football.getMatchById(req.params.id);
    if (!match) {
      res.status(404).json({ error: `Match ${req.params.id} not found` });
      return;
    }
    res.json(match);
  });

  router.get('/leagues', (_req, res) => {
    const leagues = football.getLeagues();
    res.json({ count: leagues.length, leagues });
  });

  router.get('/leagues/:id/standings', async (req, res) => {
    const leagueId = Number(req.params.id);
    if (!Number.isFinite(leagueId) || !football.getLeagueById(leagueId)) {
      res.status(404).json({ error: `League ${req.params.id} not found` });
      return;
    }
    const standings = await football.getStandings(leagueId);
    res.json({ leagueId, count: standings.length, standings });
  });

  router.get('/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json(football.search(q));
  });

  router.post('/simulator/control', (req, res) => {
    const body = (req.body ?? {}) as {
      paused?: boolean;
      speedMultiplier?: number;
      dataMode?: DataMode;
    };
    if (body.dataMode === 'hybrid' || body.dataMode === 'live-api' || body.dataMode === 'simulator') {
      football.setDataMode(body.dataMode);
    }
    const metrics = football.setSimulatorConfig(body.paused, body.speedMultiplier);
    res.json(metrics);
  });

  router.post('/simulator/goal', async (req, res) => {
    const body = (req.body ?? {}) as { matchId?: string };
    const updated = await football.triggerDemoGoal(body.matchId);
    if (!updated) {
      res.status(404).json({ error: 'No simulated match available' });
      return;
    }
    res.json(updated);
  });

  router.post('/providers/sync', async (_req, res) => {
    const synced = await football.syncExternalProviders();
    res.json({ synced, metrics: football.getStreamMetrics() });
  });

  return router;
}
