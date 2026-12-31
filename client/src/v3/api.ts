import type {
  AuthUser,
  GlobalLeague,
  RealClubSummary,
  RealKnockoutBracketResponse,
  RealLeaguePlayerStatsResponse,
  RealLeagueStandingsResponse,
  RealMatchDetailResponse,
  RealMatchesByDateResponse,
  RealMatchSummaryCard,
  RealNewsArticle,
  RealPlayerDetailResponse,
  RealSearchResponse,
  RealTeamDetailResponse,
  SavedFollowedPlayer,
  SavedFollowedTeam,
  UserFollowsState,
} from './types';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  return body as T;
}

export const v3Api = {
  getLeagues: () => getJson<{ count: number; leagues: GlobalLeague[] }>('/api/v3/leagues'),

  getMatchesByDate: (dateYmd: string, leagueSlug?: string) => {
    const qs = new URLSearchParams({ date: dateYmd });
    if (leagueSlug) qs.set('league', leagueSlug);
    return getJson<RealMatchesByDateResponse>(`/api/v3/matches?${qs.toString()}`);
  },

  getLeagueFixtures: (slug: string, dateYmd?: string) => {
    const qs = dateYmd ? `?date=${encodeURIComponent(dateYmd)}` : '';
    return getJson<{ leagueSlug: string; count: number; matches: RealMatchSummaryCard[] }>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/fixtures${qs}`,
    );
  },

  getStandings: (slug: string, season?: number) => {
    const qs = season ? `?season=${season}` : '';
    return getJson<RealLeagueStandingsResponse>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/standings${qs}`,
    );
  },

  getKnockoutBracket: (slug: string, season?: number) => {
    const qs = season ? `?season=${season}` : '';
    return getJson<RealKnockoutBracketResponse>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/knockout${qs}`,
    );
  },

  getLeaguePlayerStats: (slug: string, season?: number) => {
    const qs = season ? `?season=${season}` : '';
    return getJson<RealLeaguePlayerStatsResponse>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/player-stats${qs}`,
    );
  },

  getLeagueTeams: (slug: string) =>
    getJson<{ leagueSlug: string; count: number; teams: RealClubSummary[] }>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/teams`,
    ),

  getTeamDetail: (slug: string, teamId: string) =>
    getJson<RealTeamDetailResponse>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/teams/${encodeURIComponent(teamId)}`,
    ),

  getPlayerDetail: (slug: string, teamId: string, playerId: string) =>
    getJson<RealPlayerDetailResponse>(
      `/api/v3/leagues/${encodeURIComponent(slug)}/teams/${encodeURIComponent(teamId)}/players/${encodeURIComponent(playerId)}`,
    ),

  getMatchDetail: (slug: string, eventId: string) =>
    getJson<RealMatchDetailResponse>(
      `/api/v3/matches/${encodeURIComponent(slug)}/${encodeURIComponent(eventId)}`,
    ),

  getNews: (leagueSlug = 'all') =>
    getJson<{ count: number; articles: RealNewsArticle[] }>(
      `/api/v3/news?league=${encodeURIComponent(leagueSlug)}`,
    ),

  search: (query: string) =>
    getJson<RealSearchResponse>(`/api/v3/search?q=${encodeURIComponent(query)}`),

  getPlayerPhotos: (players: Array<{ id: string; name: string; age?: number | null }>) =>
    postJson<{ photos: Record<string, string | null> }>('/api/v3/player-photos', { players }),

  register: (username: string, email: string, password: string) =>
    postJson<{ user: AuthUser; follows: UserFollowsState }>('/api/v3/auth/register', {
      username,
      email,
      password,
    }),

  login: (username: string, password: string) =>
    postJson<{ user: AuthUser; follows: UserFollowsState }>('/api/v3/auth/login', {
      username,
      password,
    }),

  googleSignIn: (idToken: string) =>
    postJson<{ user: AuthUser; provider: 'google'; follows: UserFollowsState }>(
      '/api/v3/auth/google',
      { idToken },
    ),

  getFollows: (userId: string, idToken: string) =>
    fetch(`/api/v3/account/${encodeURIComponent(userId)}/follows`, {
      headers: { Authorization: `Bearer ${idToken}` },
    }).then((r) => {
      if (!r.ok) throw new Error(`API ${r.status}`);
      return r.json() as Promise<UserFollowsState>;
    }),

  toggleFollowTeam: (userId: string, team: SavedFollowedTeam, idToken: string) =>
    fetch(`/api/v3/account/${encodeURIComponent(userId)}/follows/team`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(team),
    }).then((r) => {
      if (!r.ok) throw new Error(`API ${r.status}`);
      return r.json() as Promise<UserFollowsState>;
    }),

  toggleFollowPlayer: (userId: string, player: SavedFollowedPlayer, idToken: string) =>
    fetch(`/api/v3/account/${encodeURIComponent(userId)}/follows/player`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(player),
    }).then((r) => {
      if (!r.ok) throw new Error(`API ${r.status}`);
      return r.json() as Promise<UserFollowsState>;
    }),
};
