import { memo } from 'react';
import { Star } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { openMatchDrawer } from '../store/slices/uiSlice';
import { ClubBadge } from './ClubBadge';

interface MatchCardProps {
  matchId: string;
}

const EMPTY_IDS: number[] = [];

export const MatchCard = memo(function MatchCard({ matchId }: MatchCardProps) {
  const dispatch = useAppDispatch();
  const match = useAppSelector((s) => s.matches.entities[matchId]);
  const flash = useAppSelector((s) => s.matches.flashMarkers[matchId]);
  const followedTeamIds = useAppSelector((s) => s.user.profile?.followedTeamIds ?? EMPTY_IDS);

  if (!match) return null;

  const isRecentFlash = flash !== undefined && Date.now() - flash.atMs < 3500;
  const flashClass =
    isRecentFlash && flash.type === 'GOAL'
      ? 'flash-goal'
      : isRecentFlash && flash.type === 'CARD'
        ? 'flash-card'
        : '';

  const isFollowed =
    followedTeamIds.includes(match.homeTeam.id) || followedTeamIds.includes(match.awayTeam.id);

  const lastGoal = [...match.events].reverse().find((e) => e.type === 'GOAL');

  return (
    <article
      className={`match-card ${flashClass}`}
      onClick={() => dispatch(openMatchDrawer(match.id))}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dispatch(openMatchDrawer(match.id));
        }
      }}
    >
      <div className="match-card-header">
        <div className="league-tag">
          <span>{match.leagueName}</span>
          <span className="source-tag mono">{match.source === 'SIMULATOR' ? 'SIM' : match.source}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isFollowed && <Star size={13} fill="var(--accent-amber)" color="var(--accent-amber)" />}
          <span
            className={`status-badge mono ${
              match.status === 'LIVE' ? 'live' : match.status === 'HT' ? 'ht' : ''
            }`}
          >
            {match.status === 'LIVE' && <span className="dot pulse" style={{ width: 6, height: 6 }} />}
            {match.status === 'LIVE' ? `${match.minute}'` : match.status}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="team-row">
          <div className="team-identity">
            <ClubBadge team={match.homeTeam} />
            <span className="team-name">{match.homeTeam.shortName}</span>
          </div>
          <span className="team-score mono">{match.homeScore}</span>
        </div>

        <div className="team-row">
          <div className="team-identity">
            <ClubBadge team={match.awayTeam} />
            <span className="team-name">{match.awayTeam.shortName}</span>
          </div>
          <span className="team-score mono">{match.awayScore}</span>
        </div>
      </div>

      <div>
        <div className="poss-mini-bar" title={`Possession ${match.stats.homePossession}% - ${match.stats.awayPossession}%`}>
          <div
            style={{
              width: `${match.stats.homePossession}%`,
              background: match.homeTeam.primaryColor,
              opacity: 0.85,
            }}
          />
          <div
            style={{
              width: `${match.stats.awayPossession}%`,
              background: match.awayTeam.primaryColor,
              opacity: 0.45,
            }}
          />
        </div>
      </div>

      <div className="match-footer mono">
        <span>
          xG {match.stats.homeXg.toFixed(2)} – {match.stats.awayXg.toFixed(2)}
        </span>
        <span>
          {lastGoal
            ? `${lastGoal.minute}' ${lastGoal.playerName.split(' ').slice(-1)[0]}`
            : `Shots ${match.stats.homeShots}–${match.stats.awayShots}`}
        </span>
      </div>
    </article>
  );
});
