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

  const finalBadge =
    match.statusDetail === 'FT' || match.statusDetail === 'Full Time'
      ? 'FT'
      : match.statusDetail.slice(0, 6) || 'FT';

  const liveLabel = match.clock ? `LIVE ${match.clock}` : 'LIVE';

  return (
    <Link
      to={`/match/${match.leagueSlug}/${match.id}`}
      className={`fm-match-row ${isLive ? 'is-live' : ''}`}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
        {isLive ? (
          <span className="fm-status-chip live mono">
            <span className="fm-live-dot" />
            <span>{liveLabel}</span>
          </span>
        ) : isFinal ? (
          <>
            <span className="fm-status-chip mono">{finalBadge}</span>
            {showDate && (
              <span className="mono" style={{ fontSize: 10.5, color: 'var(--fm-text-muted)' }}>
                {formatShortMatchDate(match.dateIso)}
              </span>
            )}
          </>
        ) : showDate ? (
          <span className="fm-status-chip mono" style={{ fontSize: 10.5 }}>
            {formatShortMatchDate(match.dateIso)}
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
          <span style={isLive ? { color: 'var(--fm-live)' } : undefined}>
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
