import type { DataMode } from '../config/env.js';

export type MatchStatus = 'LIVE' | 'HT' | 'FT' | 'SCHEDULED';
export type MatchEventType =
  | 'GOAL'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'SUBSTITUTION'
  | 'BIG_CHANCE'
  | 'VAR_CHECK';
export type MatchSide = 'HOME' | 'AWAY';
export type PredictionPick = 'HOME' | 'DRAW' | 'AWAY';
export type PredictionStatus = 'PENDING' | 'WON' | 'LOST';

export interface League {
  id: number;
  code: string;
  espnSlug: string;
  name: string;
  country: string;
  season: number;
  accentColor: string;
}

export interface TeamRef {
  id: number;
  name: string;
  shortName: string;
  code: string;
  primaryColor: string;
  secondaryColor: string;
  crestUrl?: string;
}

export interface TeamDetail extends TeamRef {
  leagueId: number;
  leagueName: string;
  country: string;
  founded: number;
  venueName: string;
  city: string;
  capacity: number;
  managerName: string;
  formation: string;
}

export interface SquadPlayer {
  id: number;
  name: string;
  teamId: number;
  teamName: string;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  shirtNumber: number;
  age: number;
  nationality: string;
  rating: number;
}

export interface PlayerProfile extends SquadPlayer {
  leagueId: number;
  leagueName: string;
  appearances: number;
  goals: number;
  assists: number;
  expectedGoals: number;
  shots: number;
  shotsOnTarget: number;
  passes: number;
  keyPasses: number;
  passAccuracy: number;
  dribblesSuccess: number;
  yellowCards: number;
  redCards: number;
}

export interface MatchStats {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeXg: number;
  awayXg: number;
  homePasses: number;
  awayPasses: number;
  homePassAccuracy: number;
  awayPassAccuracy: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export interface MatchEvent {
  id: string;
  matchId: string;
  minute: number;
  addedTime?: number;
  type: MatchEventType;
  side: MatchSide;
  teamId: number;
  playerName: string;
  assistName?: string;
  detail: string;
  emittedAtMs: number;
}

export interface MomentumPoint {
  minute: number;
  value: number; // -100 (away dominance) to +100 (home dominance)
}

export interface LineupPlayer {
  id: number;
  name: string;
  number: number;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  rating: number;
}

export interface MatchLineups {
  homeFormation: string;
  awayFormation: string;
  homeStarters: LineupPlayer[];
  awayStarters: LineupPlayer[];
}

export interface LiveMatch {
  id: string;
  leagueId: number;
  leagueName: string;
  leagueCode: string;
  source: 'SIMULATOR' | 'ESPN' | 'FOOTBALL_DATA' | 'RAPIDAPI';
  status: MatchStatus;
  minute: number;
  kickoffIso: string;
  venue: string;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  homeScore: number;
  awayScore: number;
  stats: MatchStats;
  events: MatchEvent[];
  momentum: MomentumPoint[];
  lineups: MatchLineups;
  updatedAtMs: number;
}

export interface StandingRow {
  rank: number;
  leagueId: number;
  teamId: number;
  teamName: string;
  teamCode: string;
  primaryColor: string;
  crestUrl?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: string[]; // e.g. ['W', 'W', 'D', 'L', 'W']
  zone: 'UCL' | 'UEL' | 'RELEGATION' | 'NONE';
}

export interface LeaderboardEntry {
  rank: number;
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  teamCode: string;
  primaryColor: string;
  position: string;
  appearances: number;
  goals: number;
  assists: number;
  expectedGoals: number;
  rating: number;
}

export interface Prediction {
  id: string;
  userId: string;
  matchId: string;
  homeTeamName: string;
  awayTeamName: string;
  pick: PredictionPick;
  stakeCoins: number;
  potentialReward: number;
  status: PredictionStatus;
  createdAtIso: string;
  settledAtIso?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  coins: number;
  isPro: boolean;
  followedTeamIds: number[];
  followedPlayerIds: number[];
  createdAtIso: string;
}

export interface LatencyMetrics {
  p50Ms: number;
  p95Ms: number;
  avgMs: number;
  maxMs: number;
  sampleCount: number;
}

export interface StreamMetrics {
  transport: 'KAFKA' | 'IN_MEMORY';
  dataMode: DataMode;
  activeProviders: string[];
  activeMatches: number;
  liveMatches: number;
  eventsPublished: number;
  eventsConsumed: number;
  eventsPerSec: number;
  simulatorPaused: boolean;
  simulatorSpeed: number;
  cacheBackend: 'REDIS' | 'IN_MEMORY';
  persistenceBackend: 'MONGODB' | 'IN_MEMORY';
  latency: LatencyMetrics;
  serverTimeMs: number;
}

export interface MatchUpdateEnvelope {
  eventId: string;
  match: LiveMatch;
  latestEvent?: MatchEvent;
  emittedAtMs: number;
  brokerLatencyMs: number;
}
