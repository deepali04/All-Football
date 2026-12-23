import type {
  League,
  LeaderboardEntry,
  LineupPlayer,
  LiveMatch,
  MatchEvent,
  MatchLineups,
  MatchStats,
  MomentumPoint,
  PlayerProfile,
  SquadPlayer,
  StandingRow,
  TeamDetail,
  TeamRef,
} from '../types/football.js';

export const LEAGUES: League[] = [
  {
    id: 39,
    code: 'PL',
    espnSlug: 'eng.1',
    name: 'Premier League',
    country: 'England',
    season: 2026,
    accentColor: '#16A34A',
  },
  {
    id: 140,
    code: 'PD',
    espnSlug: 'esp.1',
    name: 'La Liga',
    country: 'Spain',
    season: 2026,
    accentColor: '#EA580C',
  },
  {
    id: 135,
    code: 'SA',
    espnSlug: 'ita.1',
    name: 'Serie A',
    country: 'Italy',
    season: 2026,
    accentColor: '#2563EB',
  },
  {
    id: 78,
    code: 'BL1',
    espnSlug: 'ger.1',
    name: 'Bundesliga',
    country: 'Germany',
    season: 2026,
    accentColor: '#DC2626',
  },
  {
    id: 61,
    code: 'FL1',
    espnSlug: 'fra.1',
    name: 'Ligue 1',
    country: 'France',
    season: 2026,
    accentColor: '#0284C7',
  },
  {
    id: 2,
    code: 'CL',
    espnSlug: 'uefa.champions',
    name: 'UEFA Champions League',
    country: 'Europe',
    season: 2026,
    accentColor: '#0F766E',
  },
];

interface SeedClub {
  id: number;
  leagueId: number;
  name: string;
  shortName: string;
  code: string;
  primaryColor: string;
  secondaryColor: string;
  country: string;
  founded: number;
  venueName: string;
  city: string;
  capacity: number;
  managerName: string;
  formation: string;
  stars: Array<{
    name: string;
    pos: 'GK' | 'DEF' | 'MID' | 'FWD';
    num: number;
    nat: string;
    age: number;
    goals: number;
    assists: number;
    rating: number;
  }>;
}

const SEED_CLUBS: SeedClub[] = [
  // Premier League (39)
  {
    id: 42,
    leagueId: 39,
    name: 'Arsenal',
    shortName: 'Arsenal',
    code: 'ARS',
    primaryColor: '#EF0107',
    secondaryColor: '#FFFFFF',
    country: 'England',
    founded: 1886,
    venueName: 'Emirates Stadium',
    city: 'London',
    capacity: 60704,
    managerName: 'Mikel Arteta',
    formation: '4-3-3',
    stars: [
      { name: 'Bukayo Saka', pos: 'FWD', num: 7, nat: 'England', age: 25, goals: 14, assists: 11, rating: 7.92 },
      { name: 'Martin Odegaard', pos: 'MID', num: 8, nat: 'Norway', age: 27, goals: 8, assists: 12, rating: 7.85 },
      { name: 'Declan Rice', pos: 'MID', num: 41, nat: 'England', age: 27, goals: 5, assists: 6, rating: 7.68 },
      { name: 'William Saliba', pos: 'DEF', num: 2, nat: 'France', age: 25, goals: 2, assists: 1, rating: 7.58 },
    ],
  },
  {
    id: 40,
    leagueId: 39,
    name: 'Liverpool',
    shortName: 'Liverpool',
    code: 'LIV',
    primaryColor: '#C8102E',
    secondaryColor: '#00B2A9',
    country: 'England',
    founded: 1892,
    venueName: 'Anfield',
    city: 'Liverpool',
    capacity: 61276,
    managerName: 'Arne Slot',
    formation: '4-2-3-1',
    stars: [
      { name: 'Mohamed Salah', pos: 'FWD', num: 11, nat: 'Egypt', age: 34, goals: 19, assists: 13, rating: 8.12 },
      { name: 'Alexis Mac Allister', pos: 'MID', num: 10, nat: 'Argentina', age: 27, goals: 6, assists: 8, rating: 7.64 },
      { name: 'Virgil van Dijk', pos: 'DEF', num: 4, nat: 'Netherlands', age: 35, goals: 3, assists: 1, rating: 7.71 },
      { name: 'Luis Diaz', pos: 'FWD', num: 7, nat: 'Colombia', age: 29, goals: 11, assists: 5, rating: 7.49 },
    ],
  },
  {
    id: 50,
    leagueId: 39,
    name: 'Manchester City',
    shortName: 'Man City',
    code: 'MCI',
    primaryColor: '#6CABDD',
    secondaryColor: '#1C2C5B',
    country: 'England',
    founded: 1880,
    venueName: 'Etihad Stadium',
    city: 'Manchester',
    capacity: 53400,
    managerName: 'Pep Guardiola',
    formation: '4-1-4-1',
    stars: [
      { name: 'Erling Haaland', pos: 'FWD', num: 9, nat: 'Norway', age: 26, goals: 23, assists: 4, rating: 8.05 },
      { name: 'Phil Foden', pos: 'MID', num: 47, nat: 'England', age: 26, goals: 12, assists: 9, rating: 7.78 },
      { name: 'Rodri', pos: 'MID', num: 16, nat: 'Spain', age: 30, goals: 6, assists: 7, rating: 7.94 },
      { name: 'Josko Gvardiol', pos: 'DEF', num: 24, nat: 'Croatia', age: 24, goals: 4, assists: 3, rating: 7.48 },
    ],
  },
  {
    id: 49,
    leagueId: 39,
    name: 'Chelsea',
    shortName: 'Chelsea',
    code: 'CHE',
    primaryColor: '#034694',
    secondaryColor: '#FFFFFF',
    country: 'England',
    founded: 1905,
    venueName: 'Stamford Bridge',
    city: 'London',
    capacity: 40341,
    managerName: 'Enzo Maresca',
    formation: '4-2-3-1',
    stars: [
      { name: 'Cole Palmer', pos: 'MID', num: 20, nat: 'England', age: 24, goals: 17, assists: 10, rating: 7.98 },
      { name: 'Nicolas Jackson', pos: 'FWD', num: 15, nat: 'Senegal', age: 25, goals: 11, assists: 5, rating: 7.36 },
      { name: 'Moises Caicedo', pos: 'MID', num: 25, nat: 'Ecuador', age: 25, goals: 2, assists: 4, rating: 7.52 },
      { name: 'Levi Colwill', pos: 'DEF', num: 6, nat: 'England', age: 23, goals: 1, assists: 2, rating: 7.22 },
    ],
  },
  {
    id: 47,
    leagueId: 39,
    name: 'Tottenham Hotspur',
    shortName: 'Tottenham',
    code: 'TOT',
    primaryColor: '#132257',
    secondaryColor: '#FFFFFF',
    country: 'England',
    founded: 1882,
    venueName: 'Tottenham Hotspur Stadium',
    city: 'London',
    capacity: 62850,
    managerName: 'Ange Postecoglou',
    formation: '4-3-3',
    stars: [
      { name: 'Heung-Min Son', pos: 'FWD', num: 7, nat: 'South Korea', age: 34, goals: 12, assists: 8, rating: 7.59 },
      { name: 'James Maddison', pos: 'MID', num: 10, nat: 'England', age: 30, goals: 8, assists: 9, rating: 7.45 },
      { name: 'Dominic Solanke', pos: 'FWD', num: 19, nat: 'England', age: 29, goals: 11, assists: 3, rating: 7.31 },
      { name: 'Micky van de Ven', pos: 'DEF', num: 37, nat: 'Netherlands', age: 25, goals: 1, assists: 1, rating: 7.38 },
    ],
  },
  {
    id: 33,
    leagueId: 39,
    name: 'Manchester United',
    shortName: 'Man Utd',
    code: 'MUN',
    primaryColor: '#DA291C',
    secondaryColor: '#FBE122',
    country: 'England',
    founded: 1878,
    venueName: 'Old Trafford',
    city: 'Manchester',
    capacity: 74310,
    managerName: 'Ruben Amorim',
    formation: '3-4-2-1',
    stars: [
      { name: 'Bruno Fernandes', pos: 'MID', num: 8, nat: 'Portugal', age: 32, goals: 10, assists: 11, rating: 7.66 },
      { name: 'Kobbie Mainoo', pos: 'MID', num: 37, nat: 'England', age: 21, goals: 4, assists: 5, rating: 7.34 },
      { name: 'Rasmus Hojlund', pos: 'FWD', num: 9, nat: 'Denmark', age: 23, goals: 10, assists: 3, rating: 7.21 },
      { name: 'Lisandro Martinez', pos: 'DEF', num: 6, nat: 'Argentina', age: 28, goals: 1, assists: 2, rating: 7.32 },
    ],
  },
  {
    id: 66,
    leagueId: 39,
    name: 'Aston Villa',
    shortName: 'Aston Villa',
    code: 'AVL',
    primaryColor: '#670E36',
    secondaryColor: '#95BFE5',
    country: 'England',
    founded: 1874,
    venueName: 'Villa Park',
    city: 'Birmingham',
    capacity: 42657,
    managerName: 'Unai Emery',
    formation: '4-4-2',
    stars: [
      { name: 'Ollie Watkins', pos: 'FWD', num: 11, nat: 'England', age: 30, goals: 14, assists: 7, rating: 7.55 },
      { name: 'Morgan Rogers', pos: 'MID', num: 27, nat: 'England', age: 24, goals: 7, assists: 6, rating: 7.39 },
      { name: 'Youri Tielemans', pos: 'MID', num: 8, nat: 'Belgium', age: 29, goals: 4, assists: 7, rating: 7.42 },
      { name: 'Emiliano Martinez', pos: 'GK', num: 23, nat: 'Argentina', age: 34, goals: 0, assists: 0, rating: 7.44 },
    ],
  },
  {
    id: 34,
    leagueId: 39,
    name: 'Newcastle United',
    shortName: 'Newcastle',
    code: 'NEW',
    primaryColor: '#241F20',
    secondaryColor: '#FFFFFF',
    country: 'England',
    founded: 1892,
    venueName: "St James' Park",
    city: 'Newcastle',
    capacity: 52305,
    managerName: 'Eddie Howe',
    formation: '4-3-3',
    stars: [
      { name: 'Alexander Isak', pos: 'FWD', num: 14, nat: 'Sweden', age: 27, goals: 18, assists: 5, rating: 7.81 },
      { name: 'Anthony Gordon', pos: 'FWD', num: 10, nat: 'England', age: 25, goals: 9, assists: 8, rating: 7.47 },
      { name: 'Bruno Guimaraes', pos: 'MID', num: 39, nat: 'Brazil', age: 29, goals: 5, assists: 7, rating: 7.61 },
      { name: 'Sven Botman', pos: 'DEF', num: 4, nat: 'Netherlands', age: 26, goals: 2, assists: 1, rating: 7.29 },
    ],
  },

  // La Liga (140)
  {
    id: 541,
    leagueId: 140,
    name: 'Real Madrid',
    shortName: 'Real Madrid',
    code: 'RMA',
    primaryColor: '#00529F',
    secondaryColor: '#FEBE10',
    country: 'Spain',
    founded: 1902,
    venueName: 'Santiago Bernabeu',
    city: 'Madrid',
    capacity: 81044,
    managerName: 'Carlo Ancelotti',
    formation: '4-3-3',
    stars: [
      { name: 'Kylian Mbappe', pos: 'FWD', num: 9, nat: 'France', age: 28, goals: 22, assists: 7, rating: 8.08 },
      { name: 'Vinicius Junior', pos: 'FWD', num: 7, nat: 'Brazil', age: 26, goals: 15, assists: 11, rating: 8.01 },
      { name: 'Jude Bellingham', pos: 'MID', num: 5, nat: 'England', age: 23, goals: 12, assists: 9, rating: 7.89 },
      { name: 'Federico Valverde', pos: 'MID', num: 8, nat: 'Uruguay', age: 28, goals: 6, assists: 6, rating: 7.72 },
    ],
  },
  {
    id: 529,
    leagueId: 140,
    name: 'FC Barcelona',
    shortName: 'Barcelona',
    code: 'BAR',
    primaryColor: '#A50044',
    secondaryColor: '#004D98',
    country: 'Spain',
    founded: 1899,
    venueName: 'Spotify Camp Nou',
    city: 'Barcelona',
    capacity: 99354,
    managerName: 'Hansi Flick',
    formation: '4-2-3-1',
    stars: [
      { name: 'Lamine Yamal', pos: 'FWD', num: 19, nat: 'Spain', age: 19, goals: 13, assists: 15, rating: 8.15 },
      { name: 'Raphinha', pos: 'FWD', num: 11, nat: 'Brazil', age: 30, goals: 16, assists: 10, rating: 7.95 },
      { name: 'Pedri', pos: 'MID', num: 8, nat: 'Spain', age: 24, goals: 6, assists: 11, rating: 7.88 },
      { name: 'Robert Lewandowski', pos: 'FWD', num: 9, nat: 'Poland', age: 38, goals: 20, assists: 4, rating: 7.74 },
    ],
  },
  {
    id: 530,
    leagueId: 140,
    name: 'Atletico Madrid',
    shortName: 'Atletico',
    code: 'ATM',
    primaryColor: '#CB3524',
    secondaryColor: '#272E61',
    country: 'Spain',
    founded: 1903,
    venueName: 'Riyadh Air Metropolitano',
    city: 'Madrid',
    capacity: 70460,
    managerName: 'Diego Simeone',
    formation: '4-4-2',
    stars: [
      { name: 'Julian Alvarez', pos: 'FWD', num: 19, nat: 'Argentina', age: 26, goals: 15, assists: 6, rating: 7.72 },
      { name: 'Antoine Griezmann', pos: 'FWD', num: 7, nat: 'France', age: 35, goals: 11, assists: 9, rating: 7.64 },
      { name: 'Rodrigo De Paul', pos: 'MID', num: 5, nat: 'Argentina', age: 32, goals: 4, assists: 7, rating: 7.43 },
      { name: 'Jan Oblak', pos: 'GK', num: 13, nat: 'Slovenia', age: 33, goals: 0, assists: 0, rating: 7.51 },
    ],
  },
  {
    id: 531,
    leagueId: 140,
    name: 'Athletic Club',
    shortName: 'Athletic',
    code: 'ATH',
    primaryColor: '#EE2523',
    secondaryColor: '#FFFFFF',
    country: 'Spain',
    founded: 1898,
    venueName: 'San Mames',
    city: 'Bilbao',
    capacity: 53331,
    managerName: 'Ernesto Valverde',
    formation: '4-2-3-1',
    stars: [
      { name: 'Nico Williams', pos: 'FWD', num: 10, nat: 'Spain', age: 24, goals: 9, assists: 11, rating: 7.62 },
      { name: 'Oihan Sancet', pos: 'MID', num: 8, nat: 'Spain', age: 26, goals: 11, assists: 5, rating: 7.51 },
      { name: 'Inaki Williams', pos: 'FWD', num: 9, nat: 'Ghana', age: 32, goals: 8, assists: 7, rating: 7.38 },
      { name: 'Dani Vivian', pos: 'DEF', num: 3, nat: 'Spain', age: 27, goals: 2, assists: 1, rating: 7.34 },
    ],
  },
  {
    id: 533,
    leagueId: 140,
    name: 'Villarreal',
    shortName: 'Villarreal',
    code: 'VIL',
    primaryColor: '#FFE114',
    secondaryColor: '#005187',
    country: 'Spain',
    founded: 1923,
    venueName: 'Estadio de la Ceramica',
    city: 'Villarreal',
    capacity: 23008,
    managerName: 'Marcelino',
    formation: '4-4-2',
    stars: [
      { name: 'Alex Baena', pos: 'MID', num: 16, nat: 'Spain', age: 25, goals: 8, assists: 12, rating: 7.65 },
      { name: 'Ayoze Perez', pos: 'FWD', num: 22, nat: 'Spain', age: 33, goals: 12, assists: 4, rating: 7.41 },
      { name: 'Dani Parejo', pos: 'MID', num: 10, nat: 'Spain', age: 37, goals: 3, assists: 6, rating: 7.28 },
      { name: 'Logan Costa', pos: 'DEF', num: 2, nat: 'Cape Verde', age: 25, goals: 2, assists: 0, rating: 7.18 },
    ],
  },
  {
    id: 548,
    leagueId: 140,
    name: 'Real Sociedad',
    shortName: 'Real Sociedad',
    code: 'RSO',
    primaryColor: '#0067B1',
    secondaryColor: '#FFFFFF',
    country: 'Spain',
    founded: 1909,
    venueName: 'Reale Arena',
    city: 'San Sebastian',
    capacity: 39313,
    managerName: 'Imanol Alguacil',
    formation: '4-3-3',
    stars: [
      { name: 'Takefusa Kubo', pos: 'FWD', num: 14, nat: 'Japan', age: 25, goals: 9, assists: 8, rating: 7.54 },
      { name: 'Martin Zubimendi', pos: 'MID', num: 4, nat: 'Spain', age: 27, goals: 3, assists: 4, rating: 7.56 },
      { name: 'Mikel Oyarzabal', pos: 'FWD', num: 10, nat: 'Spain', age: 29, goals: 11, assists: 5, rating: 7.42 },
      { name: 'Igor Zubeldia', pos: 'DEF', num: 5, nat: 'Spain', age: 29, goals: 1, assists: 1, rating: 7.24 },
    ],
  },
  {
    id: 543,
    leagueId: 140,
    name: 'Real Betis',
    shortName: 'Real Betis',
    code: 'BET',
    primaryColor: '#0BB363',
    secondaryColor: '#FFFFFF',
    country: 'Spain',
    founded: 1907,
    venueName: 'Benito Villamarin',
    city: 'Seville',
    capacity: 60721,
    managerName: 'Manuel Pellegrini',
    formation: '4-2-3-1',
    stars: [
      { name: 'Isco', pos: 'MID', num: 22, nat: 'Spain', age: 34, goals: 8, assists: 9, rating: 7.61 },
      { name: 'Giovani Lo Celso', pos: 'MID', num: 20, nat: 'Argentina', age: 30, goals: 9, assists: 6, rating: 7.48 },
      { name: 'Johnny Cardoso', pos: 'MID', num: 4, nat: 'USA', age: 25, goals: 3, assists: 2, rating: 7.31 },
      { name: 'Diego Llorente', pos: 'DEF', num: 3, nat: 'Spain', age: 33, goals: 1, assists: 1, rating: 7.19 },
    ],
  },
  {
    id: 536,
    leagueId: 140,
    name: 'Sevilla FC',
    shortName: 'Sevilla',
    code: 'SEV',
    primaryColor: '#D40026',
    secondaryColor: '#FFFFFF',
    country: 'Spain',
    founded: 1890,
    venueName: 'Ramon Sanchez-Pizjuan',
    city: 'Seville',
    capacity: 43883,
    managerName: 'Garcia Pimienta',
    formation: '4-3-3',
    stars: [
      { name: 'Dodi Lukebakio', pos: 'FWD', num: 11, nat: 'Belgium', age: 29, goals: 10, assists: 4, rating: 7.38 },
      { name: 'Isaac Romero', pos: 'FWD', num: 7, nat: 'Spain', age: 26, goals: 7, assists: 4, rating: 7.18 },
      { name: 'Loic Bade', pos: 'DEF', num: 22, nat: 'France', age: 26, goals: 1, assists: 1, rating: 7.26 },
      { name: 'Orjan Nyland', pos: 'GK', num: 13, nat: 'Norway', age: 36, goals: 0, assists: 0, rating: 7.15 },
    ],
  },

  // Serie A (135)
  {
    id: 505,
    leagueId: 135,
    name: 'Inter Milan',
    shortName: 'Inter',
    code: 'INT',
    primaryColor: '#010E80',
    secondaryColor: '#000000',
    country: 'Italy',
    founded: 1908,
    venueName: 'San Siro',
    city: 'Milan',
    capacity: 75923,
    managerName: 'Simone Inzaghi',
    formation: '3-5-2',
    stars: [
      { name: 'Lautaro Martinez', pos: 'FWD', num: 10, nat: 'Argentina', age: 29, goals: 18, assists: 6, rating: 7.89 },
      { name: 'Marcus Thuram', pos: 'FWD', num: 9, nat: 'France', age: 29, goals: 15, assists: 7, rating: 7.76 },
      { name: 'Nicolo Barella', pos: 'MID', num: 23, nat: 'Italy', age: 29, goals: 5, assists: 9, rating: 7.78 },
      { name: 'Alessandro Bastoni', pos: 'DEF', num: 95, nat: 'Italy', age: 27, goals: 2, assists: 5, rating: 7.64 },
    ],
  },
  {
    id: 492,
    leagueId: 135,
    name: 'SSC Napoli',
    shortName: 'Napoli',
    code: 'NAP',
    primaryColor: '#12A0D7',
    secondaryColor: '#FFFFFF',
    country: 'Italy',
    founded: 1926,
    venueName: 'Stadio Diego Armando Maradona',
    city: 'Naples',
    capacity: 54726,
    managerName: 'Antonio Conte',
    formation: '4-3-3',
    stars: [
      { name: 'Romelu Lukaku', pos: 'FWD', num: 11, nat: 'Belgium', age: 33, goals: 14, assists: 8, rating: 7.58 },
      { name: 'Scott McTominay', pos: 'MID', num: 8, nat: 'Scotland', age: 30, goals: 9, assists: 4, rating: 7.56 },
      { name: 'Stanislav Lobotka', pos: 'MID', num: 68, nat: 'Slovakia', age: 32, goals: 2, assists: 5, rating: 7.51 },
      { name: 'Alessandro Buongiorno', pos: 'DEF', num: 4, nat: 'Italy', age: 27, goals: 2, assists: 1, rating: 7.49 },
    ],
  },
  {
    id: 489,
    leagueId: 135,
    name: 'AC Milan',
    shortName: 'AC Milan',
    code: 'MIL',
    primaryColor: '#FB090B',
    secondaryColor: '#000000',
    country: 'Italy',
    founded: 1899,
    venueName: 'San Siro',
    city: 'Milan',
    capacity: 75923,
    managerName: 'Sergio Conceicao',
    formation: '4-2-3-1',
    stars: [
      { name: 'Christian Pulisic', pos: 'FWD', num: 11, nat: 'USA', age: 28, goals: 13, assists: 9, rating: 7.72 },
      { name: 'Rafael Leao', pos: 'FWD', num: 10, nat: 'Portugal', age: 27, goals: 11, assists: 10, rating: 7.66 },
      { name: 'Tijjani Reijnders', pos: 'MID', num: 14, nat: 'Netherlands', age: 28, goals: 8, assists: 6, rating: 7.61 },
      { name: 'Mike Maignan', pos: 'GK', num: 16, nat: 'France', age: 31, goals: 0, assists: 0, rating: 7.46 },
    ],
  },
  {
    id: 496,
    leagueId: 135,
    name: 'Juventus',
    shortName: 'Juventus',
    code: 'JUV',
    primaryColor: '#111111',
    secondaryColor: '#FFFFFF',
    country: 'Italy',
    founded: 1897,
    venueName: 'Allianz Stadium',
    city: 'Turin',
    capacity: 41507,
    managerName: 'Thiago Motta',
    formation: '4-2-3-1',
    stars: [
      { name: 'Dusan Vlahovic', pos: 'FWD', num: 9, nat: 'Serbia', age: 26, goals: 15, assists: 3, rating: 7.51 },
      { name: 'Kenan Yildiz', pos: 'FWD', num: 10, nat: 'Turkey', age: 21, goals: 8, assists: 7, rating: 7.48 },
      { name: 'Teun Koopmeiners', pos: 'MID', num: 8, nat: 'Netherlands', age: 28, goals: 6, assists: 6, rating: 7.39 },
      { name: 'Bremer', pos: 'DEF', num: 3, nat: 'Brazil', age: 29, goals: 3, assists: 0, rating: 7.54 },
    ],
  },
  {
    id: 499,
    leagueId: 135,
    name: 'Atalanta',
    shortName: 'Atalanta',
    code: 'ATA',
    primaryColor: '#1E71B8',
    secondaryColor: '#000000',
    country: 'Italy',
    founded: 1907,
    venueName: 'Gewiss Stadium',
    city: 'Bergamo',
    capacity: 24950,
    managerName: 'Gian Piero Gasperini',
    formation: '3-4-1-2',
    stars: [
      { name: 'Ademola Lookman', pos: 'FWD', num: 11, nat: 'Nigeria', age: 29, goals: 16, assists: 8, rating: 7.82 },
      { name: 'Mateo Retegui', pos: 'FWD', num: 32, nat: 'Italy', age: 27, goals: 19, assists: 4, rating: 7.74 },
      { name: 'Ederson', pos: 'MID', num: 13, nat: 'Brazil', age: 27, goals: 5, assists: 5, rating: 7.59 },
      { name: 'Charles De Ketelaere', pos: 'MID', num: 17, nat: 'Belgium', age: 25, goals: 8, assists: 9, rating: 7.52 },
    ],
  },
  {
    id: 497,
    leagueId: 135,
    name: 'AS Roma',
    shortName: 'AS Roma',
    code: 'ROM',
    primaryColor: '#8E1F2F',
    secondaryColor: '#F0BC42',
    country: 'Italy',
    founded: 1927,
    venueName: 'Stadio Olimpico',
    city: 'Rome',
    capacity: 70634,
    managerName: 'Claudio Ranieri',
    formation: '3-4-2-1',
    stars: [
      { name: 'Paulo Dybala', pos: 'FWD', num: 21, nat: 'Argentina', age: 33, goals: 11, assists: 8, rating: 7.58 },
      { name: 'Artem Dovbyk', pos: 'FWD', num: 11, nat: 'Ukraine', age: 29, goals: 12, assists: 3, rating: 7.31 },
      { name: 'Manu Kone', pos: 'MID', num: 17, nat: 'France', age: 25, goals: 3, assists: 4, rating: 7.36 },
      { name: 'Gianluca Mancini', pos: 'DEF', num: 23, nat: 'Italy', age: 30, goals: 2, assists: 1, rating: 7.22 },
    ],
  },
  {
    id: 487,
    leagueId: 135,
    name: 'SS Lazio',
    shortName: 'Lazio',
    code: 'LAZ',
    primaryColor: '#87D8F7',
    secondaryColor: '#FFFFFF',
    country: 'Italy',
    founded: 1900,
    venueName: 'Stadio Olimpico',
    city: 'Rome',
    capacity: 70634,
    managerName: 'Marco Baroni',
    formation: '4-2-3-1',
    stars: [
      { name: 'Mattia Zaccagni', pos: 'FWD', num: 10, nat: 'Italy', age: 31, goals: 10, assists: 8, rating: 7.51 },
      { name: 'Valentin Castellanos', pos: 'FWD', num: 11, nat: 'Argentina', age: 28, goals: 12, assists: 4, rating: 7.37 },
      { name: 'Matteo Guendouzi', pos: 'MID', num: 8, nat: 'France', age: 27, goals: 3, assists: 5, rating: 7.42 },
      { name: 'Nuno Tavares', pos: 'DEF', num: 30, nat: 'Portugal', age: 26, goals: 1, assists: 9, rating: 7.45 },
    ],
  },
  {
    id: 502,
    leagueId: 135,
    name: 'Fiorentina',
    shortName: 'Fiorentina',
    code: 'FIO',
    primaryColor: '#482E92',
    secondaryColor: '#FFFFFF',
    country: 'Italy',
    founded: 1926,
    venueName: 'Stadio Artemio Franchi',
    city: 'Florence',
    capacity: 43147,
    managerName: 'Raffaele Palladino',
    formation: '4-2-3-1',
    stars: [
      { name: 'Moise Kean', pos: 'FWD', num: 20, nat: 'Italy', age: 26, goals: 14, assists: 3, rating: 7.49 },
      { name: 'Albert Gudmundsson', pos: 'MID', num: 10, nat: 'Iceland', age: 29, goals: 8, assists: 6, rating: 7.41 },
      { name: 'Yacine Adli', pos: 'MID', num: 29, nat: 'France', age: 26, goals: 4, assists: 6, rating: 7.32 },
      { name: 'David de Gea', pos: 'GK', num: 43, nat: 'Spain', age: 36, goals: 0, assists: 0, rating: 7.44 },
    ],
  },

  // Bundesliga (78)
  {
    id: 157,
    leagueId: 78,
    name: 'Bayern Munich',
    shortName: 'Bayern',
    code: 'BAY',
    primaryColor: '#DC052D',
    secondaryColor: '#0066B2',
    country: 'Germany',
    founded: 1900,
    venueName: 'Allianz Arena',
    city: 'Munich',
    capacity: 75024,
    managerName: 'Vincent Kompany',
    formation: '4-2-3-1',
    stars: [
      { name: 'Harry Kane', pos: 'FWD', num: 9, nat: 'England', age: 33, goals: 24, assists: 9, rating: 8.18 },
      { name: 'Jamal Musiala', pos: 'MID', num: 42, nat: 'Germany', age: 23, goals: 14, assists: 10, rating: 8.02 },
      { name: 'Michael Olise', pos: 'FWD', num: 17, nat: 'France', age: 25, goals: 11, assists: 11, rating: 7.84 },
      { name: 'Joshua Kimmich', pos: 'MID', num: 6, nat: 'Germany', age: 31, goals: 4, assists: 9, rating: 7.79 },
    ],
  },
  {
    id: 168,
    leagueId: 78,
    name: 'Bayer Leverkusen',
    shortName: 'Leverkusen',
    code: 'LEV',
    primaryColor: '#E32221',
    secondaryColor: '#111111',
    country: 'Germany',
    founded: 1904,
    venueName: 'BayArena',
    city: 'Leverkusen',
    capacity: 30210,
    managerName: 'Xabi Alonso',
    formation: '3-4-2-1',
    stars: [
      { name: 'Florian Wirtz', pos: 'MID', num: 10, nat: 'Germany', age: 23, goals: 13, assists: 14, rating: 8.06 },
      { name: 'Victor Boniface', pos: 'FWD', num: 22, nat: 'Nigeria', age: 26, goals: 14, assists: 5, rating: 7.61 },
      { name: 'Granit Xhaka', pos: 'MID', num: 34, nat: 'Switzerland', age: 34, goals: 4, assists: 8, rating: 7.72 },
      { name: 'Alejandro Grimaldo', pos: 'DEF', num: 20, nat: 'Spain', age: 31, goals: 6, assists: 11, rating: 7.68 },
    ],
  },
  {
    id: 165,
    leagueId: 78,
    name: 'Borussia Dortmund',
    shortName: 'Dortmund',
    code: 'BVB',
    primaryColor: '#FDE100',
    secondaryColor: '#111111',
    country: 'Germany',
    founded: 1909,
    venueName: 'Signal Iduna Park',
    city: 'Dortmund',
    capacity: 81365,
    managerName: 'Niko Kovac',
    formation: '4-2-3-1',
    stars: [
      { name: 'Serhou Guirassy', pos: 'FWD', num: 9, nat: 'Guinea', age: 30, goals: 16, assists: 4, rating: 7.64 },
      { name: 'Julian Brandt', pos: 'MID', num: 10, nat: 'Germany', age: 30, goals: 7, assists: 10, rating: 7.46 },
      { name: 'Jamie Gittens', pos: 'FWD', num: 43, nat: 'England', age: 22, goals: 9, assists: 6, rating: 7.43 },
      { name: 'Nico Schlotterbeck', pos: 'DEF', num: 4, nat: 'Germany', age: 27, goals: 2, assists: 3, rating: 7.48 },
    ],
  },
  {
    id: 173,
    leagueId: 78,
    name: 'RB Leipzig',
    shortName: 'RB Leipzig',
    code: 'RBL',
    primaryColor: '#DD0741',
    secondaryColor: '#FFFFFF',
    country: 'Germany',
    founded: 2009,
    venueName: 'Red Bull Arena',
    city: 'Leipzig',
    capacity: 47069,
    managerName: 'Marco Rose',
    formation: '4-4-2',
    stars: [
      { name: 'Benjamin Sesko', pos: 'FWD', num: 30, nat: 'Slovenia', age: 23, goals: 14, assists: 5, rating: 7.56 },
      { name: 'Lois Openda', pos: 'FWD', num: 11, nat: 'Belgium', age: 26, goals: 13, assists: 6, rating: 7.51 },
      { name: 'Xavi Simons', pos: 'MID', num: 10, nat: 'Netherlands', age: 23, goals: 9, assists: 10, rating: 7.71 },
      { name: 'Willi Orban', pos: 'DEF', num: 4, nat: 'Hungary', age: 34, goals: 3, assists: 1, rating: 7.36 },
    ],
  },
  {
    id: 169,
    leagueId: 78,
    name: 'Eintracht Frankfurt',
    shortName: 'Frankfurt',
    code: 'SGE',
    primaryColor: '#E1000F',
    secondaryColor: '#111111',
    country: 'Germany',
    founded: 1899,
    venueName: 'Deutsche Bank Park',
    city: 'Frankfurt',
    capacity: 58000,
    managerName: 'Dino Toppmoller',
    formation: '4-4-2',
    stars: [
      { name: 'Hugo Ekitike', pos: 'FWD', num: 11, nat: 'France', age: 24, goals: 15, assists: 7, rating: 7.66 },
      { name: 'Hugo Larsson', pos: 'MID', num: 16, nat: 'Sweden', age: 22, goals: 5, assists: 5, rating: 7.41 },
      { name: 'Mario Gotze', pos: 'MID', num: 27, nat: 'Germany', age: 34, goals: 5, assists: 6, rating: 7.29 },
      { name: 'Robin Koch', pos: 'DEF', num: 4, nat: 'Germany', age: 30, goals: 2, assists: 1, rating: 7.34 },
    ],
  },
  {
    id: 172,
    leagueId: 78,
    name: 'VfB Stuttgart',
    shortName: 'Stuttgart',
    code: 'VFB',
    primaryColor: '#E32219',
    secondaryColor: '#FFFFFF',
    country: 'Germany',
    founded: 1893,
    venueName: 'MHPArena',
    city: 'Stuttgart',
    capacity: 60058,
    managerName: 'Sebastian Hoeness',
    formation: '4-2-3-1',
    stars: [
      { name: 'Deniz Undav', pos: 'FWD', num: 26, nat: 'Germany', age: 30, goals: 13, assists: 6, rating: 7.48 },
      { name: 'Angelo Stiller', pos: 'MID', num: 6, nat: 'Germany', age: 25, goals: 4, assists: 9, rating: 7.57 },
      { name: 'Enzo Millot', pos: 'MID', num: 8, nat: 'France', age: 24, goals: 7, assists: 6, rating: 7.44 },
      { name: 'Maximilian Mittelstadt', pos: 'DEF', num: 7, nat: 'Germany', age: 29, goals: 2, assists: 7, rating: 7.38 },
    ],
  },
  {
    id: 160,
    leagueId: 78,
    name: 'SC Freiburg',
    shortName: 'Freiburg',
    code: 'SCF',
    primaryColor: '#D4001A',
    secondaryColor: '#111111',
    country: 'Germany',
    founded: 1904,
    venueName: 'Europa-Park Stadion',
    city: 'Freiburg',
    capacity: 34700,
    managerName: 'Julian Schuster',
    formation: '4-2-3-1',
    stars: [
      { name: 'Vincenzo Grifo', pos: 'MID', num: 32, nat: 'Italy', age: 33, goals: 9, assists: 10, rating: 7.49 },
      { name: 'Ritsu Doan', pos: 'FWD', num: 42, nat: 'Japan', age: 28, goals: 8, assists: 6, rating: 7.39 },
      { name: 'Maximilian Eggestein', pos: 'MID', num: 8, nat: 'Germany', age: 30, goals: 3, assists: 4, rating: 7.25 },
      { name: 'Matthias Ginter', pos: 'DEF', num: 28, nat: 'Germany', age: 32, goals: 2, assists: 1, rating: 7.28 },
    ],
  },
  {
    id: 161,
    leagueId: 78,
    name: 'VfL Wolfsburg',
    shortName: 'Wolfsburg',
    code: 'WOB',
    primaryColor: '#65B32E',
    secondaryColor: '#FFFFFF',
    country: 'Germany',
    founded: 1945,
    venueName: 'Volkswagen Arena',
    city: 'Wolfsburg',
    capacity: 28917,
    managerName: 'Ralph Hasenhuttl',
    formation: '4-4-2',
    stars: [
      { name: 'Mohamed Amoura', pos: 'FWD', num: 9, nat: 'Algeria', age: 26, goals: 11, assists: 7, rating: 7.46 },
      { name: 'Jonas Wind', pos: 'FWD', num: 23, nat: 'Denmark', age: 27, goals: 9, assists: 5, rating: 7.31 },
      { name: 'Maximilian Arnold', pos: 'MID', num: 27, nat: 'Germany', age: 32, goals: 4, assists: 6, rating: 7.29 },
      { name: 'Kamil Grabara', pos: 'GK', num: 1, nat: 'Poland', age: 27, goals: 0, assists: 0, rating: 7.26 },
    ],
  },

  // Ligue 1 (61)
  {
    id: 85,
    leagueId: 61,
    name: 'Paris Saint-Germain',
    shortName: 'PSG',
    code: 'PSG',
    primaryColor: '#004170',
    secondaryColor: '#DA291C',
    country: 'France',
    founded: 1970,
    venueName: 'Parc des Princes',
    city: 'Paris',
    capacity: 47929,
    managerName: 'Luis Enrique',
    formation: '4-3-3',
    stars: [
      { name: 'Ousmane Dembele', pos: 'FWD', num: 10, nat: 'France', age: 29, goals: 18, assists: 11, rating: 8.04 },
      { name: 'Bradley Barcola', pos: 'FWD', num: 29, nat: 'France', age: 24, goals: 14, assists: 9, rating: 7.78 },
      { name: 'Vitinha', pos: 'MID', num: 17, nat: 'Portugal', age: 26, goals: 6, assists: 8, rating: 7.82 },
      { name: 'Achraf Hakimi', pos: 'DEF', num: 2, nat: 'Morocco', age: 28, goals: 5, assists: 10, rating: 7.75 },
    ],
  },
  {
    id: 81,
    leagueId: 61,
    name: 'Olympique Marseille',
    shortName: 'Marseille',
    code: 'OM',
    primaryColor: '#2FAEE0',
    secondaryColor: '#FFFFFF',
    country: 'France',
    founded: 1899,
    venueName: 'Orange Velodrome',
    city: 'Marseille',
    capacity: 67394,
    managerName: 'Roberto De Zerbi',
    formation: '4-2-3-1',
    stars: [
      { name: 'Mason Greenwood', pos: 'FWD', num: 10, nat: 'England', age: 25, goals: 16, assists: 5, rating: 7.64 },
      { name: 'Adrien Rabiot', pos: 'MID', num: 25, nat: 'France', age: 31, goals: 6, assists: 6, rating: 7.48 },
      { name: 'Pierre-Emile Hojbjerg', pos: 'MID', num: 23, nat: 'Denmark', age: 31, goals: 3, assists: 4, rating: 7.45 },
      { name: 'Leonardo Balerdi', pos: 'DEF', num: 5, nat: 'Argentina', age: 27, goals: 1, assists: 1, rating: 7.36 },
    ],
  },
  {
    id: 91,
    leagueId: 61,
    name: 'AS Monaco',
    shortName: 'Monaco',
    code: 'ASM',
    primaryColor: '#E51B24',
    secondaryColor: '#FFFFFF',
    country: 'France',
    founded: 1924,
    venueName: 'Stade Louis II',
    city: 'Monaco',
    capacity: 18523,
    managerName: 'Adi Hutter',
    formation: '4-2-3-1',
    stars: [
      { name: 'Maghnes Akliouche', pos: 'MID', num: 11, nat: 'France', age: 24, goals: 8, assists: 9, rating: 7.56 },
      { name: 'Eliesse Ben Seghir', pos: 'FWD', num: 7, nat: 'Morocco', age: 21, goals: 9, assists: 6, rating: 7.49 },
      { name: 'Denis Zakaria', pos: 'MID', num: 6, nat: 'Switzerland', age: 30, goals: 4, assists: 3, rating: 7.44 },
      { name: 'Vanderson', pos: 'DEF', num: 2, nat: 'Brazil', age: 25, goals: 2, assists: 6, rating: 7.35 },
    ],
  },
  {
    id: 79,
    leagueId: 61,
    name: 'LOSC Lille',
    shortName: 'Lille',
    code: 'LIL',
    primaryColor: '#E01E13',
    secondaryColor: '#231F20',
    country: 'France',
    founded: 1944,
    venueName: 'Stade Pierre-Mauroy',
    city: 'Lille',
    capacity: 50186,
    managerName: 'Bruno Genesio',
    formation: '4-2-3-1',
    stars: [
      { name: 'Jonathan David', pos: 'FWD', num: 9, nat: 'Canada', age: 26, goals: 17, assists: 5, rating: 7.72 },
      { name: 'Edon Zhegrova', pos: 'FWD', num: 23, nat: 'Kosovo', age: 27, goals: 9, assists: 7, rating: 7.58 },
      { name: 'Benjamin Andre', pos: 'MID', num: 21, nat: 'France', age: 36, goals: 2, assists: 4, rating: 7.41 },
      { name: 'Lucas Chevalier', pos: 'GK', num: 30, nat: 'France', age: 25, goals: 0, assists: 0, rating: 7.52 },
    ],
  },
  {
    id: 80,
    leagueId: 61,
    name: 'Olympique Lyon',
    shortName: 'Lyon',
    code: 'OL',
    primaryColor: '#14387F',
    secondaryColor: '#DA291C',
    country: 'France',
    founded: 1950,
    venueName: 'Groupama Stadium',
    city: 'Lyon',
    capacity: 59186,
    managerName: 'Paulo Fonseca',
    formation: '4-3-3',
    stars: [
      { name: 'Rayan Cherki', pos: 'MID', num: 18, nat: 'France', age: 23, goals: 10, assists: 12, rating: 7.68 },
      { name: 'Alexandre Lacazette', pos: 'FWD', num: 10, nat: 'France', age: 35, goals: 12, assists: 4, rating: 7.42 },
      { name: 'Corentin Tolisso', pos: 'MID', num: 8, nat: 'France', age: 32, goals: 6, assists: 5, rating: 7.39 },
      { name: 'Moussa Niakhate', pos: 'DEF', num: 19, nat: 'Senegal', age: 30, goals: 1, assists: 1, rating: 7.22 },
    ],
  },
  {
    id: 84,
    leagueId: 61,
    name: 'OGC Nice',
    shortName: 'Nice',
    code: 'NIC',
    primaryColor: '#CC0000',
    secondaryColor: '#111111',
    country: 'France',
    founded: 1904,
    venueName: 'Allianz Riviera',
    city: 'Nice',
    capacity: 36178,
    managerName: 'Franck Haise',
    formation: '3-4-3',
    stars: [
      { name: 'Evann Guessand', pos: 'FWD', num: 29, nat: 'Ivory Coast', age: 25, goals: 11, assists: 6, rating: 7.45 },
      { name: 'Gaetan Laborde', pos: 'FWD', num: 24, nat: 'France', age: 32, goals: 9, assists: 5, rating: 7.34 },
      { name: 'Jonathan Clauss', pos: 'DEF', num: 92, nat: 'France', age: 34, goals: 3, assists: 8, rating: 7.36 },
      { name: 'Marcin Bulka', pos: 'GK', num: 1, nat: 'Poland', age: 27, goals: 0, assists: 0, rating: 7.39 },
    ],
  },
  {
    id: 116,
    leagueId: 61,
    name: 'RC Lens',
    shortName: 'Lens',
    code: 'RCL',
    primaryColor: '#FFD100',
    secondaryColor: '#E30613',
    country: 'France',
    founded: 1906,
    venueName: 'Stade Bollaert-Delelis',
    city: 'Lens',
    capacity: 38223,
    managerName: 'Will Still',
    formation: '3-4-1-2',
    stars: [
      { name: 'Florian Sotoca', pos: 'FWD', num: 7, nat: 'France', age: 36, goals: 7, assists: 6, rating: 7.26 },
      { name: 'Neil El Aynaoui', pos: 'MID', num: 23, nat: 'Morocco', age: 25, goals: 5, assists: 4, rating: 7.33 },
      { name: 'Facundo Medina', pos: 'DEF', num: 14, nat: 'Argentina', age: 27, goals: 2, assists: 3, rating: 7.38 },
      { name: 'Adrien Thomasson', pos: 'MID', num: 28, nat: 'France', age: 33, goals: 4, assists: 6, rating: 7.29 },
    ],
  },
  {
    id: 94,
    leagueId: 61,
    name: 'Stade Rennais',
    shortName: 'Rennes',
    code: 'REN',
    primaryColor: '#E4002B',
    secondaryColor: '#111111',
    country: 'France',
    founded: 1901,
    venueName: 'Roazhon Park',
    city: 'Rennes',
    capacity: 29778,
    managerName: 'Habib Beye',
    formation: '3-4-2-1',
    stars: [
      { name: 'Arnaud Kalimuendo', pos: 'FWD', num: 9, nat: 'France', age: 24, goals: 12, assists: 4, rating: 7.39 },
      { name: 'Ludovic Blas', pos: 'MID', num: 10, nat: 'France', age: 29, goals: 7, assists: 7, rating: 7.36 },
      { name: 'Adrien Truffert', pos: 'DEF', num: 3, nat: 'France', age: 25, goals: 2, assists: 5, rating: 7.27 },
      { name: 'Brice Samba', pos: 'GK', num: 30, nat: 'France', age: 32, goals: 0, assists: 0, rating: 7.34 },
    ],
  },
];

const LEAGUE_MAP = new Map<number, League>(LEAGUES.map((l) => [l.id, l]));

export const TEAMS: TeamDetail[] = SEED_CLUBS.map((club) => {
  const league = LEAGUE_MAP.get(club.leagueId)!;
  return {
    id: club.id,
    leagueId: club.leagueId,
    leagueName: league.name,
    name: club.name,
    shortName: club.shortName,
    code: club.code,
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    country: club.country,
    founded: club.founded,
    venueName: club.venueName,
    city: club.city,
    capacity: club.capacity,
    managerName: club.managerName,
    formation: club.formation,
  };
});

export const TEAM_MAP = new Map<number, TeamDetail>(TEAMS.map((t) => [t.id, t]));

export const PLAYERS: PlayerProfile[] = [];
let nextPlayerId = 1001;

for (const club of SEED_CLUBS) {
  const league = LEAGUE_MAP.get(club.leagueId)!;
  for (const star of club.stars) {
    const appearances = 24 + (nextPlayerId % 6);
    const shots = star.pos === 'GK' ? 0 : Math.max(star.goals * 3 + 8, 12);
    const shotsOnTarget = star.pos === 'GK' ? 0 : Math.min(shots, Math.round(shots * 0.48));
    const passes = star.pos === 'MID' ? 1480 : star.pos === 'DEF' ? 1320 : 860;
    const keyPasses = star.assists * 4 + 12;
    const expectedGoals = Number((star.goals * 0.92 + 0.4).toFixed(2));

    PLAYERS.push({
      id: nextPlayerId++,
      name: star.name,
      teamId: club.id,
      teamName: club.name,
      leagueId: club.leagueId,
      leagueName: league.name,
      position: star.pos,
      shirtNumber: star.num,
      age: star.age,
      nationality: star.nat,
      rating: star.rating,
      appearances,
      goals: star.goals,
      assists: star.assists,
      expectedGoals,
      shots,
      shotsOnTarget,
      passes,
      keyPasses,
      passAccuracy: star.pos === 'MID' ? 89 : star.pos === 'DEF' ? 91 : 82,
      dribblesSuccess: star.pos === 'FWD' ? 42 : star.pos === 'MID' ? 29 : 11,
      yellowCards: 2 + (nextPlayerId % 4),
      redCards: nextPlayerId % 19 === 0 ? 1 : 0,
    });
  }
}

export function toTeamRef(team: TeamDetail): TeamRef {
  return {
    id: team.id,
    name: team.name,
    shortName: team.shortName,
    code: team.code,
    primaryColor: team.primaryColor,
    secondaryColor: team.secondaryColor,
    crestUrl: team.crestUrl,
  };
}

export function getSquadForTeam(teamId: number): SquadPlayer[] {
  const stars = PLAYERS.filter((p) => p.teamId === teamId);
  const team = TEAM_MAP.get(teamId);
  if (!team) return [];

  const supplemental: SquadPlayer[] = [
    { id: teamId * 100 + 1, name: `${team.shortName} Keeper`, teamId, teamName: team.name, position: 'GK', shirtNumber: 1, age: 28, nationality: team.country, rating: 7.2 },
    { id: teamId * 100 + 2, name: 'Lucas Fernandez', teamId, teamName: team.name, position: 'DEF', shirtNumber: 3, age: 25, nationality: 'Spain', rating: 7.1 },
    { id: teamId * 100 + 3, name: 'Marco Bellini', teamId, teamName: team.name, position: 'DEF', shirtNumber: 5, age: 27, nationality: 'Italy', rating: 7.15 },
    { id: teamId * 100 + 4, name: 'Theo Laurent', teamId, teamName: team.name, position: 'DEF', shirtNumber: 12, age: 24, nationality: 'France', rating: 7.08 },
    { id: teamId * 100 + 5, name: 'Jonas Lindholm', teamId, teamName: team.name, position: 'MID', shirtNumber: 14, age: 26, nationality: 'Denmark', rating: 7.22 },
    { id: teamId * 100 + 6, name: 'Mateo Silva', teamId, teamName: team.name, position: 'MID', shirtNumber: 18, age: 23, nationality: 'Portugal', rating: 7.19 },
    { id: teamId * 100 + 7, name: 'Noah Becker', teamId, teamName: team.name, position: 'FWD', shirtNumber: 21, age: 22, nationality: 'Germany', rating: 7.14 },
  ];

  const combined: SquadPlayer[] = [
    ...stars.map((p) => ({
      id: p.id,
      name: p.name,
      teamId: p.teamId,
      teamName: p.teamName,
      position: p.position,
      shirtNumber: p.shirtNumber,
      age: p.age,
      nationality: p.nationality,
      rating: p.rating,
    })),
    ...supplemental,
  ];

  return combined.slice(0, 11);
}

export function buildStandingsForLeague(leagueId: number): StandingRow[] {
  const clubs =
    leagueId === 2
      ? [42, 40, 50, 541, 529, 505, 157, 85].map((id) => TEAM_MAP.get(id)!).filter(Boolean)
      : TEAMS.filter((t) => t.leagueId === leagueId);

  const formTemplates = [
    ['W', 'W', 'W', 'D', 'W'],
    ['W', 'W', 'D', 'W', 'W'],
    ['W', 'D', 'W', 'W', 'L'],
    ['W', 'L', 'W', 'D', 'W'],
    ['D', 'W', 'L', 'W', 'D'],
    ['L', 'W', 'D', 'L', 'W'],
    ['D', 'L', 'W', 'L', 'D'],
    ['L', 'D', 'L', 'W', 'L'],
  ];

  const played = leagueId === 2 ? 8 : 28;
  return clubs.map((club, index) => {
    const won = Math.max(2, Math.round(played * (0.76 - index * 0.065)));
    const drawn = Math.max(1, Math.min(played - won, 3 + (index % 4)));
    const lost = Math.max(0, played - won - drawn);
    const goalsFor = won * 2 + drawn + Math.max(4, 14 - index * 2);
    const goalsAgainst = lost * 2 + drawn + Math.max(3, 6 + index * 2);
    const points = won * 3 + drawn;
    const zone: StandingRow['zone'] =
      index < 4 ? 'UCL' : index === 4 ? 'UEL' : index >= clubs.length - 1 ? 'RELEGATION' : 'NONE';

    return {
      rank: index + 1,
      leagueId,
      teamId: club.id,
      teamName: club.name,
      teamCode: club.code,
      primaryColor: club.primaryColor,
      played,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      goalDifference: goalsFor - goalsAgainst,
      points,
      form: formTemplates[index % formTemplates.length],
      zone,
    };
  });
}

export function buildLeaderboard(
  leagueId: number,
  metric: 'goals' | 'assists',
): LeaderboardEntry[] {
  const pool = leagueId === 2 ? PLAYERS : PLAYERS.filter((p) => p.leagueId === leagueId);
  return [...pool]
    .sort((a, b) => b[metric] - a[metric] || b.rating - a.rating)
    .slice(0, 10)
    .map((p, idx) => {
      const team = TEAM_MAP.get(p.teamId)!;
      return {
        rank: idx + 1,
        playerId: p.id,
        playerName: p.name,
        teamId: p.teamId,
        teamName: p.teamName,
        teamCode: team.code,
        primaryColor: team.primaryColor,
        position: p.position,
        appearances: p.appearances,
        goals: p.goals,
        assists: p.assists,
        expectedGoals: p.expectedGoals,
        rating: p.rating,
      };
    });
}

interface FixtureBlueprint {
  id: string;
  leagueId: number;
  homeTeamId: number;
  awayTeamId: number;
  minute: number;
  status: LiveMatch['status'];
  homeScore: number;
  awayScore: number;
}

const INITIAL_FIXTURES: FixtureBlueprint[] = [
  // Premier League (4 matches)
  { id: 'pl-101', leagueId: 39, homeTeamId: 42, awayTeamId: 50, minute: 64, status: 'LIVE', homeScore: 2, awayScore: 1 },
  { id: 'pl-102', leagueId: 39, homeTeamId: 40, awayTeamId: 49, minute: 52, status: 'LIVE', homeScore: 1, awayScore: 1 },
  { id: 'pl-103', leagueId: 39, homeTeamId: 47, awayTeamId: 33, minute: 78, status: 'LIVE', homeScore: 2, awayScore: 2 },
  { id: 'pl-104', leagueId: 39, homeTeamId: 66, awayTeamId: 34, minute: 45, status: 'HT', homeScore: 1, awayScore: 0 },

  // La Liga (4 matches)
  { id: 'll-201', leagueId: 140, homeTeamId: 541, awayTeamId: 529, minute: 71, status: 'LIVE', homeScore: 2, awayScore: 2 },
  { id: 'll-202', leagueId: 140, homeTeamId: 530, awayTeamId: 531, minute: 38, status: 'LIVE', homeScore: 1, awayScore: 0 },
  { id: 'll-203', leagueId: 140, homeTeamId: 533, awayTeamId: 548, minute: 83, status: 'LIVE', homeScore: 1, awayScore: 1 },
  { id: 'll-204', leagueId: 140, homeTeamId: 543, awayTeamId: 536, minute: 27, status: 'LIVE', homeScore: 0, awayScore: 0 },

  // Serie A (4 matches)
  { id: 'sa-301', leagueId: 135, homeTeamId: 505, awayTeamId: 489, minute: 58, status: 'LIVE', homeScore: 2, awayScore: 1 },
  { id: 'sa-302', leagueId: 135, homeTeamId: 492, awayTeamId: 496, minute: 41, status: 'LIVE', homeScore: 1, awayScore: 0 },
  { id: 'sa-303', leagueId: 135, homeTeamId: 499, awayTeamId: 497, minute: 67, status: 'LIVE', homeScore: 2, awayScore: 0 },
  { id: 'sa-304', leagueId: 135, homeTeamId: 487, awayTeamId: 502, minute: 90, status: 'FT', homeScore: 2, awayScore: 1 },

  // Bundesliga (4 matches)
  { id: 'bl-401', leagueId: 78, homeTeamId: 157, awayTeamId: 168, minute: 61, status: 'LIVE', homeScore: 2, awayScore: 2 },
  { id: 'bl-402', leagueId: 78, homeTeamId: 165, awayTeamId: 173, minute: 49, status: 'LIVE', homeScore: 1, awayScore: 1 },
  { id: 'bl-403', leagueId: 78, homeTeamId: 169, awayTeamId: 172, minute: 74, status: 'LIVE', homeScore: 2, awayScore: 1 },
  { id: 'bl-404', leagueId: 78, homeTeamId: 160, awayTeamId: 161, minute: 33, status: 'LIVE', homeScore: 1, awayScore: 0 },

  // Ligue 1 (4 matches)
  { id: 'l1-501', leagueId: 61, homeTeamId: 85, awayTeamId: 81, minute: 69, status: 'LIVE', homeScore: 3, awayScore: 1 },
  { id: 'l1-502', leagueId: 61, homeTeamId: 91, awayTeamId: 79, minute: 55, status: 'LIVE', homeScore: 1, awayScore: 1 },
  { id: 'l1-503', leagueId: 61, homeTeamId: 80, awayTeamId: 84, minute: 22, status: 'LIVE', homeScore: 1, awayScore: 0 },
  { id: 'l1-504', leagueId: 61, homeTeamId: 116, awayTeamId: 94, minute: 45, status: 'HT', homeScore: 0, awayScore: 0 },

  // UEFA Champions League (4 marquee ties = 24 total concurrent matches)
  { id: 'ucl-601', leagueId: 2, homeTeamId: 42, awayTeamId: 157, minute: 76, status: 'LIVE', homeScore: 2, awayScore: 1 },
  { id: 'ucl-602', leagueId: 2, homeTeamId: 541, awayTeamId: 50, minute: 62, status: 'LIVE', homeScore: 1, awayScore: 1 },
  { id: 'ucl-603', leagueId: 2, homeTeamId: 529, awayTeamId: 85, minute: 81, status: 'LIVE', homeScore: 3, awayScore: 2 },
  { id: 'ucl-604', leagueId: 2, homeTeamId: 505, awayTeamId: 40, minute: 48, status: 'LIVE', homeScore: 1, awayScore: 1 },
];

function buildInitialLineups(homeTeam: TeamDetail, awayTeam: TeamDetail): MatchLineups {
  const toLineup = (teamId: number): LineupPlayer[] =>
    getSquadForTeam(teamId).map((p) => ({
      id: p.id,
      name: p.name,
      number: p.shirtNumber,
      position: p.position,
      rating: p.rating,
    }));

  return {
    homeFormation: homeTeam.formation,
    awayFormation: awayTeam.formation,
    homeStarters: toLineup(homeTeam.id),
    awayStarters: toLineup(awayTeam.id),
  };
}

function buildSeedEvents(
  matchId: string,
  homeTeam: TeamDetail,
  awayTeam: TeamDetail,
  homeScore: number,
  awayScore: number,
  minute: number,
  nowMs: number,
): MatchEvent[] {
  const homePlayers = PLAYERS.filter((p) => p.teamId === homeTeam.id);
  const awayPlayers = PLAYERS.filter((p) => p.teamId === awayTeam.id);
  const events: MatchEvent[] = [];

  for (let i = 0; i < homeScore; i++) {
    const scorer = homePlayers[i % homePlayers.length]?.name ?? `${homeTeam.shortName} Forward`;
    const assister = homePlayers[(i + 1) % homePlayers.length]?.name;
    const goalMin = Math.max(6, Math.min(minute - 2, Math.round(((i + 1) / (homeScore + 1)) * minute)));
    events.push({
      id: `${matchId}-ev-h-${i}`,
      matchId,
      minute: goalMin,
      type: 'GOAL',
      side: 'HOME',
      teamId: homeTeam.id,
      playerName: scorer,
      assistName: assister !== scorer ? assister : undefined,
      detail: `Clinical finish inside the box by ${scorer}`,
      emittedAtMs: nowMs - (minute - goalMin) * 15000,
    });
  }

  for (let i = 0; i < awayScore; i++) {
    const scorer = awayPlayers[i % awayPlayers.length]?.name ?? `${awayTeam.shortName} Forward`;
    const assister = awayPlayers[(i + 1) % awayPlayers.length]?.name;
    const goalMin = Math.max(9, Math.min(minute - 1, Math.round(((i + 1) / (awayScore + 1)) * minute) + 3));
    events.push({
      id: `${matchId}-ev-a-${i}`,
      matchId,
      minute: goalMin,
      type: 'GOAL',
      side: 'AWAY',
      teamId: awayTeam.id,
      playerName: scorer,
      assistName: assister !== scorer ? assister : undefined,
      detail: `Quick transition strike by ${scorer}`,
      emittedAtMs: nowMs - (minute - goalMin) * 15000,
    });
  }

  if (minute > 25) {
    const booked = awayPlayers[2 % awayPlayers.length]?.name ?? 'Central Midfielder';
    events.push({
      id: `${matchId}-ev-yc-1`,
      matchId,
      minute: Math.min(minute - 4, 29),
      type: 'YELLOW_CARD',
      side: 'AWAY',
      teamId: awayTeam.id,
      playerName: booked,
      detail: 'Tactical foul stopping a counter-attack',
      emittedAtMs: nowMs - 60000,
    });
  }

  return events.sort((a, b) => a.minute - b.minute);
}

function buildSeedMomentum(minute: number, homeBias: number): MomentumPoint[] {
  const points: MomentumPoint[] = [];
  const step = Math.max(5, Math.floor(minute / 10));
  for (let m = 5; m <= minute; m += step) {
    const wave = Math.sin(m * 0.18 + homeBias) * 42 + homeBias * 14;
    points.push({
      minute: m,
      value: Math.max(-95, Math.min(95, Math.round(wave))),
    });
  }
  return points;
}

export function createInitialMatches(): LiveMatch[] {
  const nowMs = Date.now();
  return INITIAL_FIXTURES.map((bp, idx) => {
    const league = LEAGUE_MAP.get(bp.leagueId)!;
    const homeTeam = TEAM_MAP.get(bp.homeTeamId)!;
    const awayTeam = TEAM_MAP.get(bp.awayTeamId)!;

    const homePossession = 46 + ((idx * 7) % 15);
    const awayPossession = 100 - homePossession;
    const homeShots = Math.max(bp.homeScore + 3, 5 + Math.round((bp.minute / 90) * 11));
    const awayShots = Math.max(bp.awayScore + 2, 4 + Math.round((bp.minute / 90) * 9));
    const homeShotsOnTarget = Math.max(bp.homeScore, Math.round(homeShots * 0.44));
    const awayShotsOnTarget = Math.max(bp.awayScore, Math.round(awayShots * 0.42));

    const stats: MatchStats = {
      homePossession,
      awayPossession,
      homeShots,
      awayShots,
      homeShotsOnTarget,
      awayShotsOnTarget,
      homeXg: Number((bp.homeScore * 0.68 + homeShots * 0.08).toFixed(2)),
      awayXg: Number((bp.awayScore * 0.68 + awayShots * 0.075).toFixed(2)),
      homePasses: Math.round((bp.minute / 90) * 540 * (homePossession / 50)),
      awayPasses: Math.round((bp.minute / 90) * 510 * (awayPossession / 50)),
      homePassAccuracy: 83 + (idx % 9),
      awayPassAccuracy: 80 + ((idx + 3) % 9),
      homeCorners: 2 + (idx % 6),
      awayCorners: 1 + ((idx + 2) % 5),
      homeFouls: 4 + (idx % 6),
      awayFouls: 5 + ((idx + 1) % 7),
      homeYellowCards: idx % 3,
      awayYellowCards: 1 + (idx % 2),
      homeRedCards: 0,
      awayRedCards: 0,
    };

    const kickoffMs = nowMs - bp.minute * 60_000;

    return {
      id: bp.id,
      leagueId: league.id,
      leagueName: league.name,
      leagueCode: league.code,
      source: 'SIMULATOR',
      status: bp.status,
      minute: bp.minute,
      kickoffIso: new Date(kickoffMs).toISOString(),
      venue: homeTeam.venueName,
      homeTeam: toTeamRef(homeTeam),
      awayTeam: toTeamRef(awayTeam),
      homeScore: bp.homeScore,
      awayScore: bp.awayScore,
      stats,
      events: buildSeedEvents(bp.id, homeTeam, awayTeam, bp.homeScore, bp.awayScore, bp.minute, nowMs),
      momentum: buildSeedMomentum(bp.minute, bp.homeScore - bp.awayScore),
      lineups: buildInitialLineups(homeTeam, awayTeam),
      updatedAtMs: nowMs,
    };
  });
}
