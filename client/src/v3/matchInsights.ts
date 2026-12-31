import type { RealMatchDetailResponse } from './types';

export interface ExcitementRatingResult {
  score: number;
  label: string;
  reasons: string[];
}

function parseMinuteNumber(clock: string): number {
  const match = clock.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function findStat(
  detail: RealMatchDetailResponse,
  keywords: string[],
): { home: number; away: number } | null {
  const row = detail.stats.find((s) => {
    const hay = `${s.name} ${s.label}`.toLowerCase();
    return keywords.some((kw) => hay.includes(kw));
  });
  if (!row) return null;
  return { home: row.homeNumeric, away: row.awayNumeric };
}

export function computeExcitementRating(detail: RealMatchDetailResponse): ExcitementRatingResult {
  const { match, events, stats } = detail;
  const homeGoals = Number(match.home.score ?? 0);
  const awayGoals = Number(match.away.score ?? 0);
  const totalGoals = (Number.isFinite(homeGoals) ? homeGoals : 0) + (Number.isFinite(awayGoals) ? awayGoals : 0);
  const margin = Math.abs((Number.isFinite(homeGoals) ? homeGoals : 0) - (Number.isFinite(awayGoals) ? awayGoals : 0));

  const goals = events.filter((e) => e.isGoal);
  const lateGoals = goals.filter((g) => parseMinuteNumber(g.clock) >= 75).length;
  const redCards = events.filter(
    (e) => e.isCard && e.type.toLowerCase().includes('red'),
  ).length;

  const shots = findStat(detail, ['shots', 'total shots']);
  const shotsOnTarget = findStat(detail, ['on target', 'shots on goal']);
  const totalShots = shots ? shots.home + shots.away : 0;
  const totalOnTarget = shotsOnTarget ? shotsOnTarget.home + shotsOnTarget.away : 0;

  let raw = 3.2;
  const reasons: string[] = [];

  // Goals & closeness
  raw += Math.min(3.2, totalGoals * 0.85);
  if (margin <= 1 && (totalGoals > 0 || match.state === 'post')) {
    raw += 1.1;
    reasons.push('Tight margin');
  }
  if (lateGoals > 0) {
    raw += Math.min(1.5, lateGoals * 0.9);
    reasons.push(`${lateGoals} late-stage breakthrough${lateGoals > 1 ? 's' : ''}`);
  }
  if (redCards > 0) {
    raw += Math.min(1.0, redCards * 0.7);
    reasons.push('High-drama sending off');
  }

  // Attacking volume
  if (totalShots >= 22) {
    raw += 1.2;
    reasons.push(`${totalShots} total shots`);
  } else if (totalShots >= 14) {
    raw += 0.6;
  }
  if (totalOnTarget >= 10) {
    raw += 0.8;
    reasons.push(`${totalOnTarget} shots on target`);
  } else if (stats.length === 0 && goals.length >= 3) {
    raw += 0.8;
  }

  const score = Math.max(1, Math.min(10, Math.round(raw * 10) / 10));
  const label =
    score >= 8.5
      ? 'Instant Classic'
      : score >= 7.0
        ? 'Thriller'
        : score >= 5.0
          ? 'Lively Contest'
          : 'Tactical Battle';

  if (reasons.length === 0) {
    reasons.push(totalGoals >= 2 ? 'End-to-end attacking phases' : 'Compact tactical battle');
  }

  return { score, label, reasons: reasons.slice(0, 3) };
}

export function buildCatchMeUp(detail: RealMatchDetailResponse): string[] {
  const { match, events, commentary } = detail;
  const homeName = match.home.shortName || match.home.name;
  const awayName = match.away.shortName || match.away.name;
  const homeScore = Number(match.home.score ?? 0);
  const awayScore = Number(match.away.score ?? 0);

  // Line 1: Match state & scoreline
  let line1: string;
  if (match.state === 'pre') {
    line1 = `${match.home.name} host ${match.away.name} in ${match.leagueName}.`;
  } else if (homeScore === awayScore) {
    line1 = `${homeName} and ${awayName} are level at ${homeScore}-${awayScore} (${match.statusDetail || match.clock}).`;
  } else if (homeScore > awayScore) {
    const verb = match.state === 'in' ? 'lead' : 'beat';
    line1 = `${homeName} ${verb} ${awayName} ${homeScore}-${awayScore} (${match.statusDetail || match.clock}).`;
  } else {
    const verb = match.state === 'in' ? 'lead' : 'beat';
    line1 = `${awayName} ${verb} ${homeName} ${awayScore}-${homeScore} (${match.statusDetail || match.clock}).`;
  }

  // Line 2: Key events (goals / red cards / latest commentary)
  const goals = events.filter((e) => e.isGoal);
  const reds = events.filter((e) => e.isCard && e.type.toLowerCase().includes('red'));
  let line2: string;
  if (goals.length > 0) {
    const highlights = goals
      .slice(0, 4)
      .map((g) => `${g.players[0] || g.teamName} (${g.clock})`)
      .join(', ');
    line2 = `Key strikes: ${highlights}${goals.length > 4 ? ` +${goals.length - 4} more` : ''}.`;
  } else if (reds.length > 0) {
    line2 = `Discipline flashpoint: ${reds[0].players[0] || reds[0].teamName} sent off (${reds[0].clock}).`;
  } else if (commentary.length > 0) {
    line2 = `Latest: ${commentary[0].clock ? `${commentary[0].clock} ` : ''}${commentary[0].text}`;
  } else {
    line2 = 'No major breakthroughs recorded yet — both sides probing for an opening.';
  }

  // Line 3: Possession & shots on target flow
  const poss = findStat(detail, ['possession']);
  const sot = findStat(detail, ['on target', 'shots on goal']);
  let line3: string;
  if (poss && sot) {
    line3 = `${homeName} hold ${Math.round(poss.home)}% possession with ${sot.home} shots on target vs ${awayName}'s ${sot.away}.`;
  } else if (poss) {
    line3 = `Possession split: ${homeName} ${Math.round(poss.home)}% – ${Math.round(poss.away)}% ${awayName}.`;
  } else if (sot) {
    line3 = `Shots on target: ${homeName} ${sot.home} – ${sot.away} ${awayName}.`;
  } else {
    line3 = `${match.venue ? `Venue: ${match.venue}. ` : ''}${match.leagueName} matchday action.`;
  }

  return [line1, line2, line3];
}
