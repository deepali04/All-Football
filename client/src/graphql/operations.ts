import { gql } from '@apollo/client';

export const LIVE_MATCH_FIELDS = gql`
  fragment LiveMatchFields on LiveMatch {
    id
    leagueId
    leagueName
    leagueCode
    source
    status
    minute
    kickoffIso
    venue
    homeScore
    awayScore
    updatedAtMs
    homeTeam {
      id
      name
      shortName
      code
      primaryColor
      secondaryColor
      crestUrl
    }
    awayTeam {
      id
      name
      shortName
      code
      primaryColor
      secondaryColor
      crestUrl
    }
    stats {
      homePossession
      awayPossession
      homeShots
      awayShots
      homeShotsOnTarget
      awayShotsOnTarget
      homeXg
      awayXg
      homePasses
      awayPasses
      homePassAccuracy
      awayPassAccuracy
      homeCorners
      awayCorners
      homeFouls
      awayFouls
      homeYellowCards
      awayYellowCards
      homeRedCards
      awayRedCards
    }
    events {
      id
      matchId
      minute
      addedTime
      type
      side
      teamId
      playerName
      assistName
      detail
      emittedAtMs
    }
    momentum {
      minute
      value
    }
    lineups {
      homeFormation
      awayFormation
      homeStarters {
        id
        name
        number
        position
        rating
      }
      awayStarters {
        id
        name
        number
        position
        rating
      }
    }
  }
`;

export const GET_BOOTSTRAP_DATA = gql`
  ${LIVE_MATCH_FIELDS}
  query GetBootstrapData($userId: ID!) {
    leagues {
      id
      code
      espnSlug
      name
      country
      season
      accentColor
    }
    liveMatches {
      ...LiveMatchFields
    }
    streamMetrics {
      transport
      dataMode
      activeProviders
      activeMatches
      liveMatches
      eventsPublished
      eventsConsumed
      eventsPerSec
      simulatorPaused
      simulatorSpeed
      cacheBackend
      persistenceBackend
      serverTimeMs
      latency {
        p50Ms
        p95Ms
        avgMs
        maxMs
        sampleCount
      }
    }
    userProfile(userId: $userId) {
      id
      username
      email
      coins
      isPro
      followedTeamIds
      followedPlayerIds
      createdAtIso
    }
    predictions(userId: $userId) {
      id
      userId
      matchId
      homeTeamName
      awayTeamName
      pick
      stakeCoins
      potentialReward
      status
      createdAtIso
      settledAtIso
    }
  }
`;

export const GET_LEAGUE_ANALYTICS = gql`
  query GetLeagueAnalytics($leagueId: Int!) {
    standings(leagueId: $leagueId) {
      rank
      leagueId
      teamId
      teamName
      teamCode
      primaryColor
      crestUrl
      played
      won
      drawn
      lost
      goalsFor
      goalsAgainst
      goalDifference
      points
      form
      zone
    }
    topScorers(leagueId: $leagueId) {
      rank
      playerId
      playerName
      teamId
      teamName
      teamCode
      primaryColor
      position
      appearances
      goals
      assists
      expectedGoals
      rating
    }
    topAssists(leagueId: $leagueId) {
      rank
      playerId
      playerName
      teamId
      teamName
      teamCode
      primaryColor
      position
      appearances
      goals
      assists
      expectedGoals
      rating
    }
  }
`;

export const GET_TEAM_DETAIL = gql`
  query GetTeamDetail($teamId: Int!) {
    team(id: $teamId) {
      id
      leagueId
      leagueName
      name
      shortName
      code
      primaryColor
      secondaryColor
      country
      founded
      venueName
      city
      capacity
      managerName
      formation
    }
    teamSquad(teamId: $teamId) {
      id
      name
      teamId
      teamName
      position
      shirtNumber
      age
      nationality
      rating
    }
  }
`;

export const GET_PLAYER_PROFILE = gql`
  query GetPlayerProfile($playerId: Int!) {
    player(id: $playerId) {
      id
      name
      teamId
      teamName
      leagueId
      leagueName
      position
      shirtNumber
      age
      nationality
      rating
      appearances
      goals
      assists
      expectedGoals
      shots
      shotsOnTarget
      passes
      keyPasses
      passAccuracy
      dribblesSuccess
      yellowCards
      redCards
    }
  }
`;

export const SEARCH_ALL = gql`
  query SearchAll($query: String!) {
    search(query: $query) {
      teams {
        id
        leagueId
        leagueName
        name
        shortName
        code
        primaryColor
        secondaryColor
        country
        founded
        venueName
        city
        capacity
        managerName
        formation
      }
      players {
        id
        name
        teamId
        teamName
        leagueId
        leagueName
        position
        shirtNumber
        age
        nationality
        rating
        appearances
        goals
        assists
        expectedGoals
        shots
        shotsOnTarget
        passes
        keyPasses
        passAccuracy
        dribblesSuccess
        yellowCards
        redCards
      }
      matches {
        id
        leagueId
        leagueName
        leagueCode
        status
        minute
        homeScore
        awayScore
        homeTeam {
          id
          name
          shortName
          code
          primaryColor
          secondaryColor
        }
        awayTeam {
          id
          name
          shortName
          code
          primaryColor
          secondaryColor
        }
      }
    }
  }
`;

export const MATCH_UPDATED_SUBSCRIPTION = gql`
  ${LIVE_MATCH_FIELDS}
  subscription OnMatchUpdated {
    matchUpdated {
      eventId
      emittedAtMs
      brokerLatencyMs
      latestEvent {
        id
        matchId
        minute
        type
        side
        teamId
        playerName
        assistName
        detail
        emittedAtMs
      }
      match {
        ...LiveMatchFields
      }
    }
  }
`;

export const STREAM_METRICS_SUBSCRIPTION = gql`
  subscription OnStreamMetricsUpdated {
    streamMetricsUpdated {
      transport
      dataMode
      activeProviders
      activeMatches
      liveMatches
      eventsPublished
      eventsConsumed
      eventsPerSec
      simulatorPaused
      simulatorSpeed
      cacheBackend
      persistenceBackend
      serverTimeMs
      latency {
        p50Ms
        p95Ms
        avgMs
        maxMs
        sampleCount
      }
    }
  }
`;

export const TOGGLE_FOLLOW_TEAM = gql`
  mutation ToggleFollowTeam($userId: ID!, $teamId: Int!) {
    toggleFollowTeam(userId: $userId, teamId: $teamId) {
      id
      username
      email
      coins
      isPro
      followedTeamIds
      followedPlayerIds
      createdAtIso
    }
  }
`;

export const TOGGLE_FOLLOW_PLAYER = gql`
  mutation ToggleFollowPlayer($userId: ID!, $playerId: Int!) {
    toggleFollowPlayer(userId: $userId, playerId: $playerId) {
      id
      username
      email
      coins
      isPro
      followedTeamIds
      followedPlayerIds
      createdAtIso
    }
  }
`;

export const CREATE_PREDICTION = gql`
  mutation CreatePrediction($input: CreatePredictionInput!) {
    createPrediction(input: $input) {
      id
      userId
      matchId
      homeTeamName
      awayTeamName
      pick
      stakeCoins
      potentialReward
      status
      createdAtIso
      settledAtIso
    }
  }
`;

export const SET_DATA_MODE = gql`
  mutation SetDataMode($mode: DataMode!) {
    setDataMode(mode: $mode) {
      transport
      dataMode
      activeProviders
      activeMatches
      liveMatches
      eventsPublished
      eventsConsumed
      eventsPerSec
      simulatorPaused
      simulatorSpeed
      cacheBackend
      persistenceBackend
      serverTimeMs
      latency {
        p50Ms
        p95Ms
        avgMs
        maxMs
        sampleCount
      }
    }
  }
`;

export const SET_SIMULATOR_CONFIG = gql`
  mutation SetSimulatorConfig($paused: Boolean, $speedMultiplier: Float) {
    setSimulatorConfig(paused: $paused, speedMultiplier: $speedMultiplier) {
      transport
      dataMode
      activeProviders
      activeMatches
      liveMatches
      eventsPublished
      eventsConsumed
      eventsPerSec
      simulatorPaused
      simulatorSpeed
      cacheBackend
      persistenceBackend
      serverTimeMs
      latency {
        p50Ms
        p95Ms
        avgMs
        maxMs
        sampleCount
      }
    }
  }
`;

export const TRIGGER_DEMO_GOAL = gql`
  mutation TriggerDemoGoal($matchId: ID) {
    triggerDemoGoal(matchId: $matchId) {
      id
      homeScore
      awayScore
    }
  }
`;
