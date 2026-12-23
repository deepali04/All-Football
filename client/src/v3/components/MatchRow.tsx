import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatKickoffTime, formatShortMatchDate } from '../dateUtils';
import type { RealMatchSummaryCard } from '../types';
import { TeamCrest } from './Logos';

export function MatchRow({
  match,
  showDate = false,
}: {
  match: RealMatchSummaryCard;
  showDate?: boolean;
}) {
  const isLive = match.state === 'in';
  const isFinal = match.state === 'post';
  const isPre = match.state === 'pre';

  const statusLabel = isLive
    ? match.clock || 'LIVE'
    : isFinal
      ? match.statusDetail === 'FT' || match.statusDetail === 'Full Time'
        ? 'FT'
        : match.statusDetail.slice(0, 6) || 'FT'
      : showDate
        ? formatShortMatchDate(match.dateIso)
        : '';

  return (
    <Link to={`/match/${match.leagueSlug}/${match.id}`} className="fm-match-row">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {statusLabel ? (
          <span
            className={`fm-status-chip mono ${isLive ? 'live' : ''}`}
            style={showDate && isPre ? { fontSize: 10, padding: '0 6px' } : undefined}
          >
            {statusLabel}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--fm-text-muted)' }} className="mono">
            {match.statusDetail === 'Postponed' ? 'PPD' : ''}
          </span>
        )}
      </div>

      <div className={`fm-team-cell home ${match.home.winner ? 'winner' : ''}`}>
        <span className="fm-team-label">{match.home.shortName || match.home.name}</span>
        <TeamCrest
          logo={match.home.logo}
          name={match.home.name}
          abbreviation={match.home.abbreviation}
          size={22}
        />
      </div>

      <div className={`fm-score-center mono ${isPre ? 'pre' : ''}`}>
        {isPre ? (
          formatKickoffTime(match.dateIso)
        ) : (
          <span>
            {match.home.score ?? '0'} - {match.away.score ?? '0'}
          </span>
        )}
      </div>

      <div className={`fm-team-cell away ${match.away.winner ? 'winner' : ''}`}>
        <TeamCrest
          logo={match.away.logo}
          name={match.away.name}
          abbreviation={match.away.abbreviation}
          size={22}
        />
        <span className="fm-team-label">{match.away.shortName || match.away.name}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', color: 'var(--fm-text-muted)' }}>
        <ChevronRight size={15} />
      </div>
    </Link>
  );
}
