export const typeDefs = `#graphql
  enum MatchStatus {
    LIVE
    HT
    FT
    SCHEDULED
  }

  enum MatchEventType {
    GOAL
    YELLOW_CARD
    RED_CARD
    SUBSTITUTION
    BIG_CHANCE
    VAR_CHECK
  }

  enum MatchSide {
    HOME
    AWAY
  }

  enum MatchSource {
    SIMULATOR
    ESPN
    FOOTBALL_DATA
    RAPIDAPI
  }

  enum DataMode {
    hybrid
    live_api
    simulator
  }

  enum PredictionPick {
    HOME
    DRAW
    AWAY
  }

  enum PredictionStatus {
    PENDING
    WON
    LOST
  }

  type League {
    id: Int!
    code: String!
    espnSlug: String!
    name: String!
    country: String!
    season: Int!
    accentColor: String!
  }

  type TeamRef {
    id: Int!
    name: String!
    shortName: String!
    code: String!
    primaryColor: String!
    secondaryColor: String!
    crestUrl: String
  }

  type TeamDetail {
    id: Int!
    leagueId: Int!
    leagueName: String!
    name: String!
    shortName: String!
    code: String!
    primaryColor: String!
    secondaryColor: String!
    crestUrl: String
    country: String!
    founded: Int!
    venueName: String!
    city: String!
    capacity: Int!
    managerName: String!
    formation: String!
  }

  type SquadPlayer {
    id: Int!
    name: String!
    teamId: Int!
    teamName: String!
    position: String!
    shirtNumber: Int!
    age: Int!
    nationality: String!
    rating: Float!
  }

  type PlayerProfile {
    id: Int!
    name: String!
    teamId: Int!
    teamName: String!
    leagueId: Int!
    leagueName: String!
    position: String!
    shirtNumber: Int!
    age: Int!
    nationality: String!
    rating: Float!
    appearances: Int!
    goals: Int!
    assists: Int!
    expectedGoals: Float!
    shots: Int!
    shotsOnTarget: Int!
    passes: Int!
    keyPasses: Int!
    passAccuracy: Int!
    dribblesSuccess: Int!
    yellowCards: Int!
    redCards: Int!
  }

  type MatchStats {
    homePossession: Int!
    awayPossession: Int!
    homeShots: Int!
    awayShots: Int!
    homeShotsOnTarget: Int!
    awayShotsOnTarget: Int!
    homeXg: Float!
    awayXg: Float!
    homePasses: Int!
    awayPasses: Int!
    homePassAccuracy: Int!
    awayPassAccuracy: Int!
    homeCorners: Int!
    awayCorners: Int!
    homeFouls: Int!
    awayFouls: Int!
    homeYellowCards: Int!
    awayYellowCards: Int!
    homeRedCards: Int!
    awayRedCards: Int!
  }

  type MatchEvent {
    id: ID!
    matchId: ID!
    minute: Int!
    addedTime: Int
    type: MatchEventType!
    side: MatchSide!
    teamId: Int!
    playerName: String!
    assistName: String
    detail: String!
    emittedAtMs: Float!
  }

  type MomentumPoint {
    minute: Int!
    value: Int!
  }

  type LineupPlayer {
    id: Int!
    name: String!
    number: Int!
    position: String!
    rating: Float!
  }

  type MatchLineups {
    homeFormation: String!
    awayFormation: String!
    homeStarters: [LineupPlayer!]!
    awayStarters: [LineupPlayer!]!
  }

  type LiveMatch {
    id: ID!
    leagueId: Int!
    leagueName: String!
    leagueCode: String!
    source: MatchSource!
    status: MatchStatus!
    minute: Int!
    kickoffIso: String!
    venue: String!
    homeTeam: TeamRef!
    awayTeam: TeamRef!
    homeScore: Int!
    awayScore: Int!
    stats: MatchStats!
    events: [MatchEvent!]!
    momentum: [MomentumPoint!]!
    lineups: MatchLineups!
    updatedAtMs: Float!
  }

  type StandingRow {
    rank: Int!
    leagueId: Int!
    teamId: Int!
    teamName: String!
    teamCode: String!
    primaryColor: String!
    crestUrl: String
    played: Int!
    won: Int!
    drawn: Int!
    lost: Int!
    goalsFor: Int!
    goalsAgainst: Int!
    goalDifference: Int!
    points: Int!
    form: [String!]!
    zone: String!
  }

  type LeaderboardEntry {
    rank: Int!
    playerId: Int!
    playerName: String!
    teamId: Int!
    teamName: String!
    teamCode: String!
    primaryColor: String!
    position: String!
    appearances: Int!
    goals: Int!
    assists: Int!
    expectedGoals: Float!
    rating: Float!
  }

  type SearchResults {
    teams: [TeamDetail!]!
    players: [PlayerProfile!]!
    matches: [LiveMatch!]!
  }

  type Prediction {
    id: ID!
    userId: ID!
    matchId: ID!
    homeTeamName: String!
    awayTeamName: String!
    pick: PredictionPick!
    stakeCoins: Int!
    potentialReward: Int!
    status: PredictionStatus!
    createdAtIso: String!
    settledAtIso: String
  }

  type UserProfile {
    id: ID!
    username: String!
    email: String!
    coins: Int!
    isPro: Boolean!
    followedTeamIds: [Int!]!
    followedPlayerIds: [Int!]!
    createdAtIso: String!
  }

  type LatencyMetrics {
    p50Ms: Float!
    p95Ms: Float!
    avgMs: Float!
    maxMs: Float!
    sampleCount: Int!
  }

  type StreamMetrics {
    transport: String!
    dataMode: String!
    activeProviders: [String!]!
    activeMatches: Int!
    liveMatches: Int!
    eventsPublished: Int!
    eventsConsumed: Int!
    eventsPerSec: Float!
    simulatorPaused: Boolean!
    simulatorSpeed: Float!
    cacheBackend: String!
    persistenceBackend: String!
    latency: LatencyMetrics!
    serverTimeMs: Float!
  }

  type MatchUpdateEnvelope {
    eventId: ID!
    match: LiveMatch!
    latestEvent: MatchEvent
    emittedAtMs: Float!
    brokerLatencyMs: Float!
  }

  input CreatePredictionInput {
    userId: ID!
    matchId: ID!
    pick: PredictionPick!
    stakeCoins: Int
  }

  type Query {
    leagues: [League!]!
    league(id: Int!): League
    liveMatches(leagueId: Int, status: MatchStatus, search: String): [LiveMatch!]!
    match(id: ID!): LiveMatch
    standings(leagueId: Int!): [StandingRow!]!
    topScorers(leagueId: Int!): [LeaderboardEntry!]!
    topAssists(leagueId: Int!): [LeaderboardEntry!]!
    team(id: Int!): TeamDetail
    teamSquad(teamId: Int!): [SquadPlayer!]!
    teamFixtures(teamId: Int!): [LiveMatch!]!
    player(id: Int!): PlayerProfile
    search(query: String!): SearchResults!
    userProfile(userId: ID!): UserProfile!
    predictions(userId: ID!): [Prediction!]!
    streamMetrics: StreamMetrics!
  }

  type Mutation {
    registerUser(username: String!, email: String!, password: String!): UserProfile!
    loginUser(username: String!, password: String!): UserProfile!
    toggleFollowTeam(userId: ID!, teamId: Int!): UserProfile!
    toggleFollowPlayer(userId: ID!, playerId: Int!): UserProfile!
    createPrediction(input: CreatePredictionInput!): Prediction!
    setDataMode(mode: DataMode!): StreamMetrics!
    setSimulatorConfig(paused: Boolean, speedMultiplier: Float): StreamMetrics!
    triggerDemoGoal(matchId: ID): LiveMatch
  }

  type Subscription {
    matchUpdated(leagueId: Int, matchId: ID): MatchUpdateEnvelope!
    matchEventFeed(leagueId: Int): MatchEvent!
    streamMetricsUpdated: StreamMetrics!
  }
`;
