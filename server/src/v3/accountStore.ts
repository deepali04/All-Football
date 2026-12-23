export interface SavedFollowedTeam {
  leagueSlug: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
}

export interface SavedFollowedPlayer {
  leagueSlug: string;
  teamId: string;
  playerId: string;
  playerName: string;
  teamName: string;
  teamLogo: string;
  position: string;
}

export interface UserFollowsState {
  teams: SavedFollowedTeam[];
  players: SavedFollowedPlayer[];
}

/**
 * Clean per-user rich follows store (keyed by userId) ready to back with Firestore on Cloud deployment.
 */
export class AccountFollowsStore {
  private readonly store = new Map<string, UserFollowsState>();

  getFollows(userId: string): UserFollowsState {
    const existing = this.store.get(userId);
    if (existing) {
      return { teams: [...existing.teams], players: [...existing.players] };
    }
    const empty: UserFollowsState = { teams: [], players: [] };
    this.store.set(userId, empty);
    return { teams: [], players: [] };
  }

  toggleTeam(userId: string, team: SavedFollowedTeam): UserFollowsState {
    const state = this.store.get(userId) ?? { teams: [], players: [] };
    const idx = state.teams.findIndex(
      (t) => t.teamId === team.teamId && t.leagueSlug === team.leagueSlug,
    );
    if (idx >= 0) {
      state.teams.splice(idx, 1);
    } else {
      state.teams.unshift(team);
    }
    this.store.set(userId, state);
    return this.getFollows(userId);
  }

  togglePlayer(userId: string, player: SavedFollowedPlayer): UserFollowsState {
    const state = this.store.get(userId) ?? { teams: [], players: [] };
    const idx = state.players.findIndex((p) => p.playerId === player.playerId);
    if (idx >= 0) {
      state.players.splice(idx, 1);
    } else {
      state.players.unshift(player);
    }
    this.store.set(userId, state);
    return this.getFollows(userId);
  }
}
