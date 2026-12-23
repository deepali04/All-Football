import type { DataMode } from '../config/env.js';
import type { FootballService } from '../data/footballService.js';
import type { IUserRepository } from '../infrastructure/userRepository.js';
import type { MatchStatus, PredictionPick } from '../types/football.js';

export interface GraphQLContext {
  football: FootballService;
  users: IUserRepository;
}

function mapEnumToDataMode(mode: string): DataMode {
  if (mode === 'live_api') return 'live-api';
  if (mode === 'simulator') return 'simulator';
  return 'hybrid';
}

export function createResolvers(football: FootballService, users: IUserRepository) {
  return {
    Query: {
      leagues: () => football.getLeagues(),
      league: (_: unknown, args: { id: number }) => football.getLeagueById(args.id),
      liveMatches: (
        _: unknown,
        args: { leagueId?: number | null; status?: MatchStatus | null; search?: string | null },
      ) => football.getMatches(args),
      match: (_: unknown, args: { id: string }) => football.getMatchById(args.id),
      standings: (_: unknown, args: { leagueId: number }) => football.getStandings(args.leagueId),
      topScorers: (_: unknown, args: { leagueId: number }) => football.getTopScorers(args.leagueId),
      topAssists: (_: unknown, args: { leagueId: number }) => football.getTopAssists(args.leagueId),
      team: (_: unknown, args: { id: number }) => football.getTeamById(args.id),
      teamSquad: (_: unknown, args: { teamId: number }) => football.getTeamSquad(args.teamId),
      teamFixtures: (_: unknown, args: { teamId: number }) => football.getTeamFixtures(args.teamId),
      player: (_: unknown, args: { id: number }) => football.getPlayerById(args.id),
      search: (_: unknown, args: { query: string }) => football.search(args.query),
      userProfile: (_: unknown, args: { userId: string }) => users.getProfile(args.userId),
      predictions: (_: unknown, args: { userId: string }) => users.getPredictions(args.userId),
      streamMetrics: () => football.getStreamMetrics(),
    },

    Mutation: {
      registerUser: (
        _: unknown,
        args: { username: string; email: string; password: string },
      ) => users.registerUser(args.username, args.email, args.password),

      loginUser: (_: unknown, args: { username: string; password: string }) =>
        users.loginUser(args.username, args.password),

      toggleFollowTeam: (_: unknown, args: { userId: string; teamId: number }) =>
        users.toggleFollowTeam(args.userId, args.teamId),

      toggleFollowPlayer: (_: unknown, args: { userId: string; playerId: number }) =>
        users.toggleFollowPlayer(args.userId, args.playerId),

      createPrediction: (
        _: unknown,
        args: {
          input: {
            userId: string;
            matchId: string;
            pick: PredictionPick;
            stakeCoins?: number | null;
          };
        },
      ) => {
        const match = football.getMatchById(args.input.matchId);
        if (!match) {
          throw new Error(`Match ${args.input.matchId} not found.`);
        }
        return users.createPrediction({
          userId: args.input.userId,
          matchId: match.id,
          homeTeamName: match.homeTeam.name,
          awayTeamName: match.awayTeam.name,
          pick: args.input.pick,
          stakeCoins: args.input.stakeCoins ?? undefined,
        });
      },

      setDataMode: (_: unknown, args: { mode: string }) =>
        football.setDataMode(mapEnumToDataMode(args.mode)),

      setSimulatorConfig: (
        _: unknown,
        args: { paused?: boolean | null; speedMultiplier?: number | null },
      ) => football.setSimulatorConfig(args.paused, args.speedMultiplier),

      triggerDemoGoal: (_: unknown, args: { matchId?: string | null }) =>
        football.triggerDemoGoal(args.matchId),
    },

    Subscription: {
      matchUpdated: {
        subscribe: (_: unknown, args: { leagueId?: number | null; matchId?: string | null }) =>
          football.pubsub.subscribe('MATCH_UPDATED', (envelope) => {
            if (args.matchId && envelope.match.id !== args.matchId) return false;
            if (args.leagueId && envelope.match.leagueId !== args.leagueId) return false;
            return true;
          }),
        resolve: (payload: unknown) => payload,
      },

      matchEventFeed: {
        subscribe: (_: unknown, args: { leagueId?: number | null }) =>
          football.pubsub.subscribe('MATCH_EVENT', (event) => {
            if (!args.leagueId) return true;
            const match = football.getMatchById(event.matchId);
            return match?.leagueId === args.leagueId;
          }),
        resolve: (payload: unknown) => payload,
      },

      streamMetricsUpdated: {
        subscribe: () => football.pubsub.subscribe('METRICS_UPDATED'),
        resolve: (payload: unknown) => payload,
      },
    },
  };
}
