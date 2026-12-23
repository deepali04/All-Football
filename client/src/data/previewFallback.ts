import type {
  League,
  LeaderboardEntry,
  LiveMatch,
  MatchEvent,
  PlayerProfile,
  StandingRow,
  StreamMetrics,
  TeamDetail,
  UserProfile,
} from '../types/football';

export const PREVIEW_LEAGUES: League[] = [
  { id: 39, code: 'PL', espnSlug: 'eng.1', name: 'Premier League', country: 'England', season: 2026, accentColor: '#0e8359' },
  { id: 140, code: 'PD', espnSlug: 'esp.1', name: 'La Liga', country: 'Spain', season: 2026, accentColor: '#ea580c' },
  { id: 135, code: 'SA', espnSlug: 'ita.1', name: 'Serie A', country: 'Italy', season: 2026, accentColor: '#2563eb' },
  { id: 78, code: 'BL1', espnSlug: 'ger.1', name: 'Bundesliga', country: 'Germany', season: 2026, accentColor: '#dc2626' },
  { id: 61, code: 'FL1', espnSlug: 'fra.1', name: 'Ligue 1', country: 'France', season: 2026, accentColor: '#0284c7' },
  { id: 2, code: 'CL', espnSlug: 'uefa.champions', name: 'UEFA Champions League', country: 'Europe', season: 2026, accentColor: '#0f766e' },
];

export const PREVIEW_TEAMS: TeamDetail[] = [
  { id: 42, leagueId: 39, leagueName: 'Premier League', name: 'Arsenal', shortName: 'Arsenal', code: 'ARS', primaryColor: '#EF0107', secondaryColor: '#FFFFFF', country: 'England', founded: 1886, venueName: 'Emirates Stadium', city: 'London', capacity: 60704, managerName: 'Mikel Arteta', formation: '4-3-3' },
  { id: 50, leagueId: 39, leagueName: 'Premier League', name: 'Manchester City', shortName: 'Man City', code: 'MCI', primaryColor: '#6CABDD', secondaryColor: '#1C2C5B', country: 'England', founded: 1880, venueName: 'Etihad Stadium', city: 'Manchester', capacity: 53400, managerName: 'Pep Guardiola', formation: '4-1-4-1' },
  { id: 40, leagueId: 39, leagueName: 'Premier League', name: 'Liverpool', shortName: 'Liverpool', code: 'LIV', primaryColor: '#C8102E', secondaryColor: '#FFFFFF', country: 'England', founded: 1892, venueName: 'Anfield', city: 'Liverpool', capacity: 61276, managerName: 'Arne Slot', formation: '4-2-3-1' },
  { id: 49, leagueId: 39, leagueName: 'Premier League', name: 'Chelsea', shortName: 'Chelsea', code: 'CHE', primaryColor: '#034694', secondaryColor: '#FFFFFF', country: 'England', founded: 1905, venueName: 'Stamford Bridge', city: 'London', capacity: 40341, managerName: 'Enzo Maresca', formation: '4-2-3-1' },
  { id: 47, leagueId: 39, leagueName: 'Premier League', name: 'Tottenham Hotspur', shortName: 'Tottenham', code: 'TOT', primaryColor: '#132257', secondaryColor: '#FFFFFF', country: 'England', founded: 1882, venueName: 'Tottenham Hotspur Stadium', city: 'London', capacity: 62850, managerName: 'Ange Postecoglou', formation: '4-3-3' },
  { id: 33, leagueId: 39, leagueName: 'Premier League', name: 'Manchester United', shortName: 'Man Utd', code: 'MUN', primaryColor: '#DA291C', secondaryColor: '#FBE122', country: 'England', founded: 1878, venueName: 'Old Trafford', city: 'Manchester', capacity: 74310, managerName: 'Ruben Amorim', formation: '3-4-2-1' },
  { id: 66, leagueId: 39, leagueName: 'Premier League', name: 'Aston Villa', shortName: 'Aston Villa', code: 'AVL', primaryColor: '#670E36', secondaryColor: '#95BFE5', country: 'England', founded: 1874, venueName: 'Villa Park', city: 'Birmingham', capacity: 42657, managerName: 'Unai Emery', formation: '4-4-2' },
  { id: 34, leagueId: 39, leagueName: 'Premier League', name: 'Newcastle United', shortName: 'Newcastle', code: 'NEW', primaryColor: '#241F20', secondaryColor: '#FFFFFF', country: 'England', founded: 1892, venueName: "St James' Park", city: 'Newcastle', capacity: 52305, managerName: 'Eddie Howe', formation: '4-3-3' },
  { id: 541, leagueId: 140, leagueName: 'La Liga', name: 'Real Madrid', shortName: 'Real Madrid', code: 'RMA', primaryColor: '#00529F', secondaryColor: '#FEBE10', country: 'Spain', founded: 1902, venueName: 'Santiago Bernabeu', city: 'Madrid', capacity: 81044, managerName: 'Carlo Ancelotti', formation: '4-3-3' },
  { id: 529, leagueId: 140, leagueName: 'La Liga', name: 'FC Barcelona', shortName: 'Barcelona', code: 'BAR', primaryColor: '#A50044', secondaryColor: '#004D98', country: 'Spain', founded: 1899, venueName: 'Spotify Camp Nou', city: 'Barcelona', capacity: 99354, managerName: 'Hansi Flick', formation: '4-2-3-1' },
  { id: 530, leagueId: 140, leagueName: 'La Liga', name: 'Atletico Madrid', shortName: 'Atletico', code: 'ATM', primaryColor: '#CB3524', secondaryColor: '#272E61', country: 'Spain', founded: 1903, venueName: 'Metropolitano', city: 'Madrid', capacity: 70460, managerName: 'Diego Simeone', formation: '4-4-2' },
  { id: 531, leagueId: 140, leagueName: 'La Liga', name: 'Athletic Club', shortName: 'Athletic', code: 'ATH', primaryColor: '#EE2523', secondaryColor: '#FFFFFF', country: 'Spain', founded: 1898, venueName: 'San Mames', city: 'Bilbao', capacity: 53331, managerName: 'Ernesto Valverde', formation: '4-2-3-1' },
  { id: 505, leagueId: 135, leagueName: 'Serie A', name: 'Inter Milan', shortName: 'Inter', code: 'INT', primaryColor: '#010E80', secondaryColor: '#000000', country: 'Italy', founded: 1908, venueName: 'San Siro', city: 'Milan', capacity: 75923, managerName: 'Simone Inzaghi', formation: '3-5-2' },
  { id: 489, leagueId: 135, leagueName: 'Serie A', name: 'AC Milan', shortName: 'AC Milan', code: 'MIL', primaryColor: '#FB090B', secondaryColor: '#000000', country: 'Italy', founded: 1899, venueName: 'San Siro', city: 'Milan', capacity: 75923, managerName: 'Sergio Conceicao', formation: '4-2-3-1' },
  { id: 492, leagueId: 135, leagueName: 'Serie A', name: 'SSC Napoli', shortName: 'Napoli', code: 'NAP', primaryColor: '#12A0D7', secondaryColor: '#FFFFFF', country: 'Italy', founded: 1926, venueName: 'Stadio Maradona', city: 'Naples', capacity: 54726, managerName: 'Antonio Conte', formation: '4-3-3' },
  { id: 496, leagueId: 135, leagueName: 'Serie A', name: 'Juventus', shortName: 'Juventus', code: 'JUV', primaryColor: '#111111', secondaryColor: '#FFFFFF', country: 'Italy', founded: 1897, venueName: 'Allianz Stadium', city: 'Turin', capacity: 41507, managerName: 'Thiago Motta', formation: '4-2-3-1' },
  { id: 157, leagueId: 78, leagueName: 'Bundesliga', name: 'Bayern Munich', shortName: 'Bayern', code: 'BAY', primaryColor: '#DC052D', secondaryColor: '#0066B2', country: 'Germany', founded: 1900, venueName: 'Allianz Arena', city: 'Munich', capacity: 75024, managerName: 'Vincent Kompany', formation: '4-2-3-1' },
  { id: 168, leagueId: 78, leagueName: 'Bundesliga', name: 'Bayer Leverkusen', shortName: 'Leverkusen', code: 'LEV', primaryColor: '#E32221', secondaryColor: '#111111', country: 'Germany', founded: 1904, venueName: 'BayArena', city: 'Leverkusen', capacity: 30210, managerName: 'Xabi Alonso', formation: '3-4-2-1' },
  { id: 165, leagueId: 78, leagueName: 'Bundesliga', name: 'Borussia Dortmund', shortName: 'Dortmund', code: 'BVB', primaryColor: '#D9A700', secondaryColor: '#111111', country: 'Germany', founded: 1909, venueName: 'Signal Iduna Park', city: 'Dortmund', capacity: 81365, managerName: 'Niko Kovac', formation: '4-2-3-1' },
  { id: 173, leagueId: 78, leagueName: 'Bundesliga', name: 'RB Leipzig', shortName: 'RB Leipzig', code: 'RBL', primaryColor: '#DD0741', secondaryColor: '#FFFFFF', country: 'Germany', founded: 2009, venueName: 'Red Bull Arena', city: 'Leipzig', capacity: 47069, managerName: 'Marco Rose', formation: '4-4-2' },
  { id: 85, leagueId: 61, leagueName: 'Ligue 1', name: 'Paris Saint-Germain', shortName: 'PSG', code: 'PSG', primaryColor: '#004170', secondaryColor: '#DA291C', country: 'France', founded: 1970, venueName: 'Parc des Princes', city: 'Paris', capacity: 47929, managerName: 'Luis Enrique', formation: '4-3-3' },
  { id: 81, leagueId: 61, leagueName: 'Ligue 1', name: 'Olympique Marseille', shortName: 'Marseille', code: 'OM', primaryColor: '#2FAEE0', secondaryColor: '#FFFFFF', country: 'France', founded: 1899, venueName: 'Orange Velodrome', city: 'Marseille', capacity: 67394, managerName: 'Roberto De Zerbi', formation: '4-2-3-1' },
  { id: 91, leagueId: 61, leagueName: 'Ligue 1', name: 'AS Monaco', shortName: 'Monaco', code: 'ASM', primaryColor: '#E51B24', secondaryColor: '#FFFFFF', country: 'France', founded: 1924, venueName: 'Stade Louis II', city: 'Monaco', capacity: 18523, managerName: 'Adi Hutter', formation: '4-2-3-1' },
  { id: 79, leagueId: 61, leagueName: 'Ligue 1', name: 'LOSC Lille', shortName: 'Lille', code: 'LIL', primaryColor: '#E01E13', secondaryColor: '#231F20', country: 'France', founded: 1944, venueName: 'Stade Pierre-Mauroy', city: 'Lille', capacity: 50186, managerName: 'Bruno Genesio', formation: '4-2-3-1' },
];

export const PREVIEW_PLAYERS: PlayerProfile[] = [
  { id: 1001, name: 'Bukayo Saka', teamId: 42, teamName: 'Arsenal', leagueId: 39, leagueName: 'Premier League', position: 'FWD', shirtNumber: 7, age: 25, nationality: 'England', rating: 7.92, appearances: 27, goals: 14, assists: 11, expectedGoals: 13.2, shots: 56, shotsOnTarget: 28, passes: 910, keyPasses: 56, passAccuracy: 85, dribblesSuccess: 44, yellowCards: 3, redCards: 0 },
  { id: 1002, name: 'Erling Haaland', teamId: 50, teamName: 'Manchester City', leagueId: 39, leagueName: 'Premier League', position: 'FWD', shirtNumber: 9, age: 26, nationality: 'Norway', rating: 8.05, appearances: 28, goals: 23, assists: 4, expectedGoals: 21.6, shots: 82, shotsOnTarget: 41, passes: 420, keyPasses: 21, passAccuracy: 79, dribblesSuccess: 18, yellowCards: 2, redCards: 0 },
  { id: 1003, name: 'Mohamed Salah', teamId: 40, teamName: 'Liverpool', leagueId: 39, leagueName: 'Premier League', position: 'FWD', shirtNumber: 11, age: 34, nationality: 'Egypt', rating: 8.12, appearances: 28, goals: 19, assists: 13, expectedGoals: 17.8, shots: 74, shotsOnTarget: 37, passes: 880, keyPasses: 64, passAccuracy: 83, dribblesSuccess: 39, yellowCards: 1, redCards: 0 },
  { id: 1004, name: 'Cole Palmer', teamId: 49, teamName: 'Chelsea', leagueId: 39, leagueName: 'Premier League', position: 'MID', shirtNumber: 20, age: 24, nationality: 'England', rating: 7.98, appearances: 27, goals: 17, assists: 10, expectedGoals: 15.1, shots: 68, shotsOnTarget: 33, passes: 1120, keyPasses: 59, passAccuracy: 87, dribblesSuccess: 41, yellowCards: 4, redCards: 0 },
  { id: 1005, name: 'Kylian Mbappe', teamId: 541, teamName: 'Real Madrid', leagueId: 140, leagueName: 'La Liga', position: 'FWD', shirtNumber: 9, age: 28, nationality: 'France', rating: 8.08, appearances: 27, goals: 22, assists: 7, expectedGoals: 20.1, shots: 86, shotsOnTarget: 43, passes: 760, keyPasses: 38, passAccuracy: 84, dribblesSuccess: 51, yellowCards: 2, redCards: 0 },
  { id: 1006, name: 'Lamine Yamal', teamId: 529, teamName: 'FC Barcelona', leagueId: 140, leagueName: 'La Liga', position: 'FWD', shirtNumber: 19, age: 19, nationality: 'Spain', rating: 8.15, appearances: 27, goals: 13, assists: 15, expectedGoals: 11.4, shots: 64, shotsOnTarget: 30, passes: 1090, keyPasses: 72, passAccuracy: 86, dribblesSuccess: 68, yellowCards: 2, redCards: 0 },
  { id: 1007, name: 'Lautaro Martinez', teamId: 505, teamName: 'Inter Milan', leagueId: 135, leagueName: 'Serie A', position: 'FWD', shirtNumber: 10, age: 29, nationality: 'Argentina', rating: 7.89, appearances: 26, goals: 18, assists: 6, expectedGoals: 16.4, shots: 69, shotsOnTarget: 34, passes: 640, keyPasses: 32, passAccuracy: 81, dribblesSuccess: 26, yellowCards: 4, redCards: 0 },
  { id: 1008, name: 'Harry Kane', teamId: 157, teamName: 'Bayern Munich', leagueId: 78, leagueName: 'Bundesliga', position: 'FWD', shirtNumber: 9, age: 33, nationality: 'England', rating: 8.18, appearances: 26, goals: 24, assists: 9, expectedGoals: 22.3, shots: 88, shotsOnTarget: 47, passes: 790, keyPasses: 45, passAccuracy: 85, dribblesSuccess: 19, yellowCards: 2, redCards: 0 },
  { id: 1009, name: 'Florian Wirtz', teamId: 168, teamName: 'Bayer Leverkusen', leagueId: 78, leagueName: 'Bundesliga', position: 'MID', shirtNumber: 10, age: 23, nationality: 'Germany', rating: 8.06, appearances: 26, goals: 13, assists: 14, expectedGoals: 11.9, shots: 59, shotsOnTarget: 29, passes: 1310, keyPasses: 68, passAccuracy: 89, dribblesSuccess: 54, yellowCards: 3, redCards: 0 },
  { id: 1010, name: 'Ousmane Dembele', teamId: 85, teamName: 'Paris Saint-Germain', leagueId: 61, leagueName: 'Ligue 1', position: 'FWD', shirtNumber: 10, age: 29, nationality: 'France', rating: 8.04, appearances: 25, goals: 18, assists: 11, expectedGoals: 16.2, shots: 71, shotsOnTarget: 35, passes: 940, keyPasses: 58, passAccuracy: 85, dribblesSuccess: 61, yellowCards: 2, redCards: 0 },
];

const TEAM_MAP = new Map(PREVIEW_TEAMS.map((t) => [t.id, t]));
const LEAGUE_MAP = new Map(PREVIEW_LEAGUES.map((l) => [l.id, l]));

const PAIRINGS: Array<[string, number, number, number, number, 'LIVE' | 'HT' | 'FT', number, number]> = [
  ['sim-pl-1', 39, 42, 50, 64, 'LIVE', 2, 1],
  ['sim-pl-2', 39, 40, 49, 52, 'LIVE', 1, 1],
  ['sim-pl-3', 39, 47, 33, 78, 'LIVE', 2, 2],
  ['sim-pl-4', 39, 66, 34, 45, 'HT', 1, 0],
  ['sim-ll-1', 140, 541, 529, 71, 'LIVE', 2, 2],
  ['sim-ll-2', 140, 530, 531, 38, 'LIVE', 1, 0],
  ['sim-ll-3', 140, 541, 530, 62, 'LIVE', 1, 1],
  ['sim-ll-4', 140, 529, 531, 29, 'LIVE', 2, 0],
  ['sim-sa-1', 135, 505, 489, 58, 'LIVE', 2, 1],
  ['sim-sa-2', 135, 492, 496, 41, 'LIVE', 1, 0],
  ['sim-sa-3', 135, 505, 492, 74, 'LIVE', 1, 1],
  ['sim-sa-4', 135, 489, 496, 90, 'FT', 2, 1],
  ['sim-bl-1', 78, 157, 168, 61, 'LIVE', 2, 2],
  ['sim-bl-2', 78, 165, 173, 49, 'LIVE', 1, 1],
  ['sim-bl-3', 78, 157, 165, 81, 'LIVE', 3, 1],
  ['sim-bl-4', 78, 168, 173, 33, 'LIVE', 1, 0],
  ['sim-l1-1', 61, 85, 81, 69, 'LIVE', 3, 1],
  ['sim-l1-2', 61, 91, 79, 55, 'LIVE', 1, 1],
  ['sim-l1-3', 61, 85, 91, 24, 'LIVE', 1, 0],
  ['sim-l1-4', 61, 81, 79, 45, 'HT', 0, 0],
  ['sim-cl-1', 2, 42, 157, 76, 'LIVE', 2, 1],
  ['sim-cl-2', 2, 541, 50, 62, 'LIVE', 1, 1],
  ['sim-cl-3', 2, 529, 85, 81, 'LIVE', 3, 2],
  ['sim-cl-4', 2, 505, 40, 48, 'LIVE', 1, 1],
];

export function createPreviewBootstrap(): {
  leagues: League[];
  matches: LiveMatch[];
  metrics: StreamMetrics;
  profile: UserProfile;
} {
  const now = Date.now();
  const matches: LiveMatch[] = PAIRINGS.map(([id, leagueId, homeId, awayId, minute, status, hs, as], idx) => {
    const league = LEAGUE_MAP.get(leagueId)!;
    const home = TEAM_MAP.get(homeId)!;
    const away = TEAM_MAP.get(awayId)!;
    const hp = 46 + ((idx * 5) % 15);
    const homePlayer = PREVIEW_PLAYERS.find((p) => p.teamId === homeId)?.name ?? `${home.shortName} #9`;
    const awayPlayer = PREVIEW_PLAYERS.find((p) => p.teamId === awayId)?.name ?? `${away.shortName} #10`;

    return {
      id,
      leagueId,
      leagueName: league.name,
      leagueCode: league.code,
      source: 'SIMULATOR',
      status,
      minute,
      kickoffIso: new Date(now - minute * 60000).toISOString(),
      venue: home.venueName,
      homeTeam: { id: home.id, name: home.name, shortName: home.shortName, code: home.code, primaryColor: home.primaryColor, secondaryColor: home.secondaryColor },
      awayTeam: { id: away.id, name: away.name, shortName: away.shortName, code: away.code, primaryColor: away.primaryColor, secondaryColor: away.secondaryColor },
      homeScore: hs,
      awayScore: as,
      stats: {
        homePossession: hp,
        awayPossession: 100 - hp,
        homeShots: hs + 7,
        awayShots: as + 6,
        homeShotsOnTarget: hs + 3,
        awayShotsOnTarget: as + 2,
        homeXg: Number((hs * 0.72 + 0.54).toFixed(2)),
        awayXg: Number((as * 0.72 + 0.41).toFixed(2)),
        homePasses: Math.round((minute / 90) * 520),
        awayPasses: Math.round((minute / 90) * 470),
        homePassAccuracy: 87,
        awayPassAccuracy: 84,
        homeCorners: 4 + (idx % 4),
        awayCorners: 2 + (idx % 3),
        homeFouls: 6 + (idx % 4),
        awayFouls: 7 + (idx % 4),
        homeYellowCards: 1,
        awayYellowCards: 1 + (idx % 2),
        homeRedCards: 0,
        awayRedCards: 0,
      },
      events: [
        {
          id: `${id}-g1`,
          matchId: id,
          minute: Math.max(8, Math.round(minute * 0.35)),
          type: 'GOAL',
          side: 'HOME',
          teamId: home.id,
          playerName: homePlayer,
          detail: `Clinical strike from ${homePlayer} inside the area`,
          emittedAtMs: now - 120000,
        },
        ...(as > 0
          ? [
              {
                id: `${id}-g2`,
                matchId: id,
                minute: Math.max(14, Math.round(minute * 0.65)),
                type: 'GOAL' as const,
                side: 'AWAY' as const,
                teamId: away.id,
                playerName: awayPlayer,
                detail: `Counter-attack finish by ${awayPlayer}`,
                emittedAtMs: now - 45000,
              },
            ]
          : []),
      ],
      momentum: Array.from({ length: 12 }, (_, step) => ({
        minute: Math.min(minute, (step + 1) * Math.max(4, Math.floor(minute / 12))),
        value: Math.round(Math.sin(step * 0.9 + idx) * 58 + (hs - as) * 14),
      })),
      lineups: {
        homeFormation: home.formation,
        awayFormation: away.formation,
        homeStarters: [
          { id: home.id * 10 + 1, name: `${home.shortName} GK`, number: 1, position: 'GK', rating: 7.2 },
          { id: home.id * 10 + 2, name: homePlayer, number: 9, position: 'FWD', rating: 8.1 },
          { id: home.id * 10 + 3, name: 'Central Midfielder', number: 8, position: 'MID', rating: 7.6 },
          { id: home.id * 10 + 4, name: 'Center Back', number: 4, position: 'DEF', rating: 7.5 },
        ],
        awayStarters: [
          { id: away.id * 10 + 1, name: `${away.shortName} GK`, number: 1, position: 'GK', rating: 7.1 },
          { id: away.id * 10 + 2, name: awayPlayer, number: 10, position: 'FWD', rating: 7.8 },
          { id: away.id * 10 + 3, name: 'Playmaker', number: 10, position: 'MID', rating: 7.4 },
          { id: away.id * 10 + 4, name: 'Fullback', number: 2, position: 'DEF', rating: 7.3 },
        ],
      },
      updatedAtMs: now,
    };
  });

  return {
    leagues: PREVIEW_LEAGUES,
    matches,
    metrics: {
      transport: 'IN_MEMORY',
      dataMode: 'hybrid',
      activeProviders: ['SANDBOX_PREVIEW_SIM'],
      activeMatches: matches.length,
      liveMatches: matches.filter((m) => m.status === 'LIVE' || m.status === 'HT').length,
      eventsPublished: 24,
      eventsConsumed: 24,
      eventsPerSec: 2.2,
      simulatorPaused: false,
      simulatorSpeed: 1,
      cacheBackend: 'IN_MEMORY',
      persistenceBackend: 'IN_MEMORY',
      latency: { p50Ms: 1.4, p95Ms: 3.1, avgMs: 1.8, maxMs: 4.2, sampleCount: 24 },
      serverTimeMs: now,
    },
    profile: {
      id: 'demo-analyst',
      username: 'analyst_demo',
      email: 'demo@all-football.dev',
      coins: 120,
      isPro: false,
      followedTeamIds: [42, 541, 157],
      followedPlayerIds: [1001, 1005, 1008],
      createdAtIso: new Date(now).toISOString(),
    },
  };
}

export function advancePreviewMatch(match: LiveMatch): { next: LiveMatch; event?: MatchEvent } {
  const now = Date.now();
  const next: LiveMatch = {
    ...match,
    stats: { ...match.stats },
    events: [...match.events],
    momentum: [...match.momentum],
    updatedAtMs: now,
  };

  if (next.status === 'HT') {
    next.status = 'LIVE';
    next.minute = 46;
    return { next };
  }
  if (next.status === 'FT') {
    next.status = 'LIVE';
    next.minute = 1;
    next.homeScore = 0;
    next.awayScore = 0;
    next.events = [];
    next.stats.homeXg = 0;
    next.stats.awayXg = 0;
    return { next };
  }

  next.minute += 1;
  if (next.minute === 45) {
    next.status = 'HT';
    return { next };
  }
  if (next.minute >= 90) {
    next.minute = 90;
    next.status = 'FT';
    return { next };
  }

  const delta = Math.round((Math.random() - 0.5) * 4);
  next.stats.homePossession = Math.max(34, Math.min(66, next.stats.homePossession + delta));
  next.stats.awayPossession = 100 - next.stats.homePossession;
  next.stats.homePasses += 6;
  next.stats.awayPasses += 5;

  const roll = Math.random();
  let event: MatchEvent | undefined;
  if (roll < 0.14) {
    const isHome = Math.random() < next.stats.homePossession / 100;
    const team = isHome ? next.homeTeam : next.awayTeam;
    const scorer = PREVIEW_PLAYERS.find((p) => p.teamId === team.id)?.name ?? `${team.shortName} Striker`;
    if (isHome) {
      next.homeScore += 1;
      next.stats.homeShots += 1;
      next.stats.homeShotsOnTarget += 1;
      next.stats.homeXg = Number((next.stats.homeXg + 0.34).toFixed(2));
    } else {
      next.awayScore += 1;
      next.stats.awayShots += 1;
      next.stats.awayShotsOnTarget += 1;
      next.stats.awayXg = Number((next.stats.awayXg + 0.34).toFixed(2));
    }
    event = {
      id: `prev-ev-${next.id}-${now}`,
      matchId: next.id,
      minute: next.minute,
      type: 'GOAL',
      side: isHome ? 'HOME' : 'AWAY',
      teamId: team.id,
      playerName: scorer,
      detail: `Goal! ${scorer} fires home for ${team.shortName}`,
      emittedAtMs: now,
    };
    next.events = [...next.events, event].slice(-20);
  } else if (roll < 0.32) {
    const isHome = Math.random() < 0.5;
    if (isHome) {
      next.stats.homeShots += 1;
      next.stats.homeXg = Number((next.stats.homeXg + 0.12).toFixed(2));
    } else {
      next.stats.awayShots += 1;
      next.stats.awayXg = Number((next.stats.awayXg + 0.12).toFixed(2));
    }
  }

  next.momentum = [...next.momentum, { minute: next.minute, value: Math.round((Math.random() - 0.48) * 85) }].slice(-18);
  return { next, event };
}

export function getPreviewStandings(leagueId: number): StandingRow[] {
  const clubs = leagueId === 2 ? PREVIEW_TEAMS.slice(0, 8) : PREVIEW_TEAMS.filter((t) => t.leagueId === leagueId);
  const forms = [
    ['W', 'W', 'W', 'D', 'W'],
    ['W', 'W', 'D', 'W', 'W'],
    ['W', 'D', 'W', 'W', 'L'],
    ['D', 'W', 'L', 'W', 'W'],
  ];
  return clubs.map((club, idx) => {
    const won = 19 - idx * 2;
    const drawn = 5 + (idx % 3);
    const lost = Math.max(1, 28 - won - drawn);
    const gf = won * 2 + 12;
    const ga = lost * 2 + 8;
    return {
      rank: idx + 1,
      leagueId,
      teamId: club.id,
      teamName: club.name,
      teamCode: club.code,
      primaryColor: club.primaryColor,
      played: 28,
      won,
      drawn,
      lost,
      goalsFor: gf,
      goalsAgainst: ga,
      goalDifference: gf - ga,
      points: won * 3 + drawn,
      form: forms[idx % forms.length],
      zone: idx < 4 ? 'UCL' : idx === 4 ? 'UEL' : idx >= clubs.length - 1 ? 'RELEGATION' : 'NONE',
    };
  });
}

export function getPreviewLeaderboard(leagueId: number, metric: 'goals' | 'assists'): LeaderboardEntry[] {
  const pool = leagueId === 2 ? PREVIEW_PLAYERS : PREVIEW_PLAYERS.filter((p) => p.leagueId === leagueId);
  const source = pool.length > 0 ? pool : PREVIEW_PLAYERS;
  return [...source]
    .sort((a, b) => b[metric] - a[metric])
    .map((p, idx) => {
      const team = TEAM_MAP.get(p.teamId);
      return {
        rank: idx + 1,
        playerId: p.id,
        playerName: p.name,
        teamId: p.teamId,
        teamName: p.teamName,
        teamCode: team?.code ?? 'CLB',
        primaryColor: team?.primaryColor ?? '#0e8359',
        position: p.position,
        appearances: p.appearances,
        goals: p.goals,
        assists: p.assists,
        expectedGoals: p.expectedGoals,
        rating: p.rating,
      };
    });
}
