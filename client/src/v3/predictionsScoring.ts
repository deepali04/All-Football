import type { RealMatchSummaryCard } from './types';

export interface PredictionLeague {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  ownerName: string;
  memberIds: string[];
  memberNames: Record<string, string>;
  createdAt: string;
}

export interface MatchPrediction {
  id: string;
  leagueId: string;
  userId: string;
  userName: string;
  leagueSlug: string;
  eventId: string;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
  kickoff: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  points: number;
  exactHits: number;
  correctOutcomes: number;
  totalPredictions: number;
}

export function getMatchOutcome(homeScore: number, awayScore: number): 'H' | 'D' | 'A' {
  if (homeScore > awayScore) return 'H';
  if (homeScore < awayScore) return 'A';
  return 'D';
}

export function scorePrediction(
  predHome: number,
  predAway: number,
  actualHome: number,
  actualAway: number,
): { points: number; exact: boolean; outcome: boolean } {
  if (predHome === actualHome && predAway === actualAway) {
    return { points: 3, exact: true, outcome: true };
  }
  if (getMatchOutcome(predHome, predAway) === getMatchOutcome(actualHome, actualAway)) {
    return { points: 1, exact: false, outcome: true };
  }
  return { points: 0, exact: false, outcome: false };
}

export function computeLeaderboard(
  league: PredictionLeague,
  predictions: MatchPrediction[],
  matchesByEventId: Map<string, RealMatchSummaryCard>,
): LeaderboardEntry[] {
  const entries = new Map<string, LeaderboardEntry>();

  for (const memberId of league.memberIds) {
    entries.set(memberId, {
      userId: memberId,
      userName: league.memberNames[memberId] || 'GoalMate Fan',
      points: 0,
      exactHits: 0,
      correctOutcomes: 0,
      totalPredictions: 0,
    });
  }

  for (const pred of predictions) {
    const existing = entries.get(pred.userId) ?? {
      userId: pred.userId,
      userName: pred.userName || 'GoalMate Fan',
      points: 0,
      exactHits: 0,
      correctOutcomes: 0,
      totalPredictions: 0,
    };

    existing.totalPredictions += 1;

    const match = matchesByEventId.get(pred.eventId);
    if (match && (match.state === 'post' || match.state === 'in')) {
      const actualHome = Number(match.home.score ?? 0);
      const actualAway = Number(match.away.score ?? 0);
      if (Number.isFinite(actualHome) && Number.isFinite(actualAway)) {
        const scored = scorePrediction(pred.homeScore, pred.awayScore, actualHome, actualAway);
        existing.points += scored.points;
        if (scored.exact) existing.exactHits += 1;
        else if (scored.outcome) existing.correctOutcomes += 1;
      }
    }

    entries.set(pred.userId, existing);
  }

  return Array.from(entries.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.exactHits !== a.exactHits) return b.exactHits - a.exactHits;
    if (b.correctOutcomes !== a.correctOutcomes) return b.correctOutcomes - a.correctOutcomes;
    return a.userName.localeCompare(b.userName);
  });
}
