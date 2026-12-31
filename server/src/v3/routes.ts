import { Router } from 'express';
import type { IUserRepository } from '../infrastructure/userRepository.js';
import {
  AccountFollowsStore,
  type SavedFollowedPlayer,
  type SavedFollowedTeam,
} from './accountStore.js';
import type { EspnGlobalService } from './espnGlobalService.js';
import {
  type AuthenticatedRequest,
  defaultFirebaseTokenVerifier,
  extractBearerToken,
  type FirebaseTokenVerifier,
  requireFirebaseAuth,
} from './firebaseAuth.js';
import type { PlayerPhotoRequest, PlayerPhotoService } from './playerPhotoService.js';

export function createV3Router(
  espn: EspnGlobalService,
  users: IUserRepository,
  follows: AccountFollowsStore,
  photos?: PlayerPhotoService,
  verifyToken: FirebaseTokenVerifier = defaultFirebaseTokenVerifier,
): Router {
  const router = Router();

  router.get('/leagues', (_req, res) => {
    const leagues = espn.getLeagues();
    res.json({ count: leagues.length, leagues });
  });

  router.get('/matches', async (req, res) => {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const league = typeof req.query.league === 'string' ? req.query.league : undefined;
    const data = await espn.getMatchesByDate(date, league);
    res.json(data);
  });

  router.get('/leagues/:slug/fixtures', async (req, res) => {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const matches = await espn.getLeagueFixtures(req.params.slug, date);
    res.json({ leagueSlug: req.params.slug, count: matches.length, matches });
  });

  router.get('/leagues/:slug/standings', async (req, res) => {
    const seasonRaw = req.query.season ? Number(req.query.season) : undefined;
    const data = await espn.getStandings(
      req.params.slug,
      seasonRaw && Number.isFinite(seasonRaw) ? seasonRaw : undefined,
    );
    if (!data) {
      res.status(404).json({ error: `League ${req.params.slug} not found` });
      return;
    }
    res.json(data);
  });

  router.get('/leagues/:slug/knockout', async (req, res) => {
    const seasonRaw = req.query.season ? Number(req.query.season) : undefined;
    const data = await espn.getKnockoutBracket(
      req.params.slug,
      seasonRaw && Number.isFinite(seasonRaw) ? seasonRaw : undefined,
    );
    if (!data) {
      res.status(404).json({ error: `Knockout bracket unavailable for ${req.params.slug}` });
      return;
    }
    res.json(data);
  });

  router.get('/leagues/:slug/player-stats', async (req, res) => {
    const seasonRaw = req.query.season ? Number(req.query.season) : undefined;
    const data = await espn.getLeaguePlayerStats(
      req.params.slug,
      seasonRaw && Number.isFinite(seasonRaw) ? seasonRaw : undefined,
    );
    res.json(data);
  });

  router.get('/leagues/:slug/teams', async (req, res) => {
    const teams = await espn.getLeagueTeams(req.params.slug);
    res.json({ leagueSlug: req.params.slug, count: teams.length, teams });
  });

  router.get('/leagues/:slug/teams/:teamId', async (req, res) => {
    const detail = await espn.getTeamDetail(req.params.slug, req.params.teamId);
    if (!detail) {
      res.status(404).json({ error: `Team ${req.params.teamId} not found in ${req.params.slug}` });
      return;
    }
    res.json(detail);
  });

  router.get('/leagues/:slug/teams/:teamId/players/:playerId', async (req, res) => {
    const detail = await espn.getPlayerDetail(
      req.params.slug,
      req.params.teamId,
      req.params.playerId,
      photos,
    );
    if (!detail) {
      res.status(404).json({ error: `Player ${req.params.playerId} not found` });
      return;
    }
    res.json(detail);
  });

  router.get('/matches/:slug/:eventId', async (req, res) => {
    const detail = await espn.getMatchDetail(req.params.slug, req.params.eventId);
    if (!detail) {
      res.status(404).json({ error: `Match ${req.params.eventId} not found` });
      return;
    }
    res.json(detail);
  });

  router.get('/news', async (req, res) => {
    const league = typeof req.query.league === 'string' ? req.query.league : 'all';
    const articles = await espn.getNews(league);
    res.json({ count: articles.length, articles });
  });

  router.get('/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const result = await espn.search(q);
    res.json(result);
  });

  router.post('/player-photos', async (req, res) => {
    if (!photos) {
      res.json({ photos: {} });
      return;
    }
    const raw = (req.body as { players?: PlayerPhotoRequest[] } | undefined)?.players;
    const list = Array.isArray(raw)
      ? raw
          .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim())
          .slice(0, 60)
      : [];
    const resolved = await photos.getPhotos(list);
    res.json({ photos: resolved });
  });

  // Account Auth & Persistent Follows
  router.post('/auth/register', async (req, res) => {
    try {
      const { username, email, password } = (req.body ?? {}) as {
        username?: string;
        email?: string;
        password?: string;
      };
      const profile = await users.registerUser(username ?? '', email ?? '', password ?? '');
      res.status(201).json({ user: profile, follows: follows.getFollows(profile.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed' });
    }
  });

  router.post('/auth/login', async (req, res) => {
    try {
      const { username, password } = (req.body ?? {}) as {
        username?: string;
        password?: string;
      };
      const profile = await users.loginUser(username ?? '', password ?? '');
      res.json({ user: profile, follows: follows.getFollows(profile.id) });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials' });
    }
  });

  router.post('/auth/google', async (req, res) => {
    const bodyToken =
      typeof (req.body as { idToken?: unknown } | undefined)?.idToken === 'string'
        ? ((req.body as { idToken: string }).idToken).trim()
        : null;
    const token = extractBearerToken(req) || bodyToken;
    if (!token) {
      res.status(401).json({ error: 'Missing Firebase ID token' });
      return;
    }

    let verified;
    try {
      verified = await verifyToken(token);
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Invalid Firebase ID token',
      });
      return;
    }

    try {
      const normalizedEmail = verified.email.trim().toLowerCase();
      const baseUsername = (verified.name ?? normalizedEmail.split('@')[0])
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .slice(0, 20)
        .toLowerCase();
      try {
        const created = await users.registerUser(
          baseUsername.length >= 3 ? baseUsername : `fan_${baseUsername}`,
          normalizedEmail,
          `google-oauth-${verified.uid}`,
        );
        res.json({
          user: { ...created, id: verified.uid },
          provider: 'google',
          follows: follows.getFollows(verified.uid),
        });
      } catch {
        const existing = await users.loginUser(normalizedEmail, `google-oauth-${verified.uid}`);
        res.json({
          user: { ...existing, id: verified.uid },
          provider: 'google',
          follows: follows.getFollows(verified.uid),
        });
      }
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Google sign-in failed' });
    }
  });

  const requireAuth = requireFirebaseAuth(verifyToken);

  router.get('/account/:userId/follows', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.firebaseUser?.uid !== req.params.userId) {
      res.status(403).json({ error: 'Forbidden: cannot access another user follows' });
      return;
    }
    res.json(follows.getFollows(req.params.userId));
  });

  router.post('/account/:userId/follows/team', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.firebaseUser?.uid !== req.params.userId) {
      res.status(403).json({ error: 'Forbidden: cannot modify another user follows' });
      return;
    }
    const body = (req.body ?? {}) as Partial<SavedFollowedTeam>;
    if (!body.teamId || !body.leagueSlug || !body.teamName) {
      res.status(400).json({ error: 'teamId, leagueSlug, and teamName are required' });
      return;
    }
    const updated = follows.toggleTeam(req.params.userId, {
      leagueSlug: body.leagueSlug,
      teamId: String(body.teamId),
      teamName: body.teamName,
      teamLogo: body.teamLogo ?? '',
    });
    res.json(updated);
  });

  router.post('/account/:userId/follows/player', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.firebaseUser?.uid !== req.params.userId) {
      res.status(403).json({ error: 'Forbidden: cannot modify another user follows' });
      return;
    }
    const body = (req.body ?? {}) as Partial<SavedFollowedPlayer>;
    if (!body.playerId || !body.playerName || !body.teamId || !body.leagueSlug) {
      res.status(400).json({ error: 'playerId, playerName, teamId, and leagueSlug are required' });
      return;
    }
    const updated = follows.togglePlayer(req.params.userId, {
      leagueSlug: body.leagueSlug,
      teamId: String(body.teamId),
      playerId: String(body.playerId),
      playerName: body.playerName,
      teamName: body.teamName ?? '',
      teamLogo: body.teamLogo ?? '',
      position: body.position ?? '',
    });
    res.json(updated);
  });

  return router;
}
