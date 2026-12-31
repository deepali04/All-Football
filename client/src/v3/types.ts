export interface GlobalLeague {
  slug: string;
  name: string;
  shortName: string;
  country: string;
  tier: 'top' | 'all';
  logoLight: string;
  logoDark: string;
  availableSeasons: number[];
  hasTable: boolean;
}

export type RealMatchState = 'pre' | 'in' | 'post';

export interface RealTeamRef {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  color: string;
  score?: string;
  winner?: boolean;
  form?: string;
}

export interface RealMatchSummaryCard {
  id: string;
  leagueSlug: string;
  leagueName: string;
  leagueLogoLight: string;
  leagueLogoDark: string;
  country: string;
  dateIso: string;
  state: RealMatchState;
  statusDetail: string;
  clock: string;
  venue: string;
  home: RealTeamRef;
  away: RealTeamRef;
}

export interface RealLeagueMatchesGroup {
  leagueSlug: string;
  leagueName: string;
  country: string;
  logoLight: string;
  logoDark: string;
  matches: RealMatchSummaryCard[];
}

export interface RealMatchesByDateResponse {
  date: string;
  totalMatches: number;
  liveCount: number;
  groups: RealLeagueMatchesGroup[];
}

export interface RealStandingEntry {
  rank: number;
  teamId: string;
  teamName: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  noteDescription?: string;
  noteColor?: string;
}

export interface RealStandingsGroup {
  groupName: string;
  seasonDisplay: string;
  entries: RealStandingEntry[];
}

export interface RealLeagueStandingsResponse {
  leagueSlug: string;
  leagueName: string;
  country: string;
  logoLight: string;
  logoDark: string;
  season: number;
  availableSeasons: number[];
  groups: RealStandingsGroup[];
}

export interface RealClubSummary {
  id: string;
  leagueSlug: string;
  leagueName: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  color: string;
  location: string;
}

export interface RealRosterPlayer {
  id: string;
  fullName: string;
  shortName: string;
  jersey: string;
  position: string;
  positionGroup: 'Goalkeepers' | 'Defenders' | 'Midfielders' | 'Forwards';
  age: number | null;
  height: string;
  weight: string;
  nationality: string;
  flagUrl?: string;
  headshot?: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  leagueSlug: string;
  appearances: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
}

export interface RealTeamDetailResponse {
  club: RealClubSummary;
  recordSummary: string;
  standingSummary: string;
  venue: string;
  roster: RealRosterPlayer[];
  schedule: RealMatchSummaryCard[];
}

export interface RealMatchStatRow {
  label: string;
  name: string;
  homeValue: string;
  awayValue: string;
  homeNumeric: number;
  awayNumeric: number;
}

export interface RealMatchTimelineEvent {
  id: string;
  clock: string;
  type: string;
  isGoal: boolean;
  isCard: boolean;
  teamId: string;
  teamName: string;
  side: 'home' | 'away' | 'neutral';
  text: string;
  players: string[];
}

export interface RealLineupEntry {
  id: string;
  name: string;
  jersey: string;
  position: string;
  starter: boolean;
  subbedIn?: boolean;
  subbedOut?: boolean;
}

export interface RealMatchDetailResponse {
  match: RealMatchSummaryCard;
  attendance?: number;
  referee?: string;
  stats: RealMatchStatRow[];
  events: RealMatchTimelineEvent[];
  homeFormation: string;
  awayFormation: string;
  homeLineup: RealLineupEntry[];
  awayLineup: RealLineupEntry[];
  commentary: Array<{ clock: string; text: string }>;
}

export interface RealNewsArticle {
  id: string;
  headline: string;
  description: string;
  publishedIso: string;
  imageUrl?: string;
  linkUrl: string;
  source: string;
  leagueSlug: string;
}

export interface RealSearchResponse {
  query: string;
  leagues: Array<{ slug: string; name: string; country: string; logoLight: string; logoDark: string }>;
  teams: RealClubSummary[];
  players: RealRosterPlayer[];
}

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

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  provider?: 'google' | 'password';
}

export interface UserFollowsState {
  teams: SavedFollowedTeam[];
  players: SavedFollowedPlayer[];
}

export interface KnockoutTieTeam {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  score?: string;
  aggregateScore?: number;
  winner: boolean;
}

export interface KnockoutTie {
  id: string;
  roundLabel: string;
  teamA: KnockoutTieTeam;
  teamB: KnockoutTieTeam;
  legs: RealMatchSummaryCard[];
  statusText: string;
  primaryEventId: string;
}

export interface KnockoutRound {
  label: string;
  detail: string;
  value: string;
  ties: KnockoutTie[];
}

export interface RealKnockoutBracketResponse {
  leagueSlug: string;
  leagueName: string;
  season: number;
  seasonDisplay: string;
  availableSeasons: number[];
  rounds: KnockoutRound[];
}

export interface RealPlayerStatsSummary {
  appearances: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  shots: number;
  shotsOnTarget: number;
  accuratePasses: number;
  passAccuracyPct: number;
  tackles: number;
  interceptions: number;
  saves: number;
}

export interface RealPlayerDetailResponse {
  player: RealRosterPlayer;
  club: RealClubSummary;
  stats: RealPlayerStatsSummary;
  recentMatches: RealMatchSummaryCard[];
}

export interface RealLeagueLeaderPlayer {
  rank: number;
  playerId: string;
  playerName: string;
  headshot?: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  value: number;
  displayValue: string;
}

export interface RealLeagueStatCategory {
  name: string;
  displayName: string;
  players: RealLeagueLeaderPlayer[];
}

export interface RealLeaguePlayerStatsResponse {
  leagueSlug: string;
  leagueName: string;
  season: number;
  seasonDisplay: string;
  availableSeasons: number[];
  categories: RealLeagueStatCategory[];
}
