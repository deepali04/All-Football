import { Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KnockoutRound, KnockoutTie } from '../types';
import { TeamCrest } from './Logos';

function TieCard({
  tie,
  leagueSlug,
}: {
  tie: KnockoutTie;
  leagueSlug: string;
}) {
  return (
    <div
      style={{
        background: 'var(--fm-card-elevated)',
        border: '1px solid var(--fm-border)',
        borderRadius: 12,
        overflow: 'hidden',
        minWidth: 235,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 11px',
          borderBottom: '1px solid var(--fm-border-subtle)',
          fontSize: 11,
          color: 'var(--fm-text-muted)',
          fontWeight: 600,
        }}
      >
        <span>{tie.statusText}</span>
        <Link
          to={`/match/${leagueSlug}/${tie.primaryEventId}`}
          style={{ color: 'var(--fm-live)', textDecoration: 'none', fontWeight: 700 }}
        >
          Match ›
        </Link>
      </div>

      {[tie.teamA, tie.teamB].map((team, idx) => (
        <Link
          key={`${tie.id}-${team.id}-${idx}`}
          to={`/match/${leagueSlug}/${tie.primaryEventId}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '8px 11px',
            textDecoration: 'none',
            color: team.winner ? 'var(--fm-text)' : 'var(--fm-text-secondary)',
            fontWeight: team.winner ? 800 : 500,
            fontSize: 13,
            borderTop: idx === 1 ? '1px solid var(--fm-border-subtle)' : 'none',
            background: team.winner ? 'var(--fm-live-soft)' : 'transparent',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <TeamCrest
              logo={team.logo}
              name={team.name}
              abbreviation={team.abbreviation}
              size={20}
            />
            <span
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {team.shortName || team.name}
            </span>
          </span>

          <span
            className="mono"
            style={{
              fontSize: 13.5,
              fontWeight: team.winner ? 800 : 600,
              color: team.winner ? 'var(--fm-live)' : 'var(--fm-text)',
              flexShrink: 0,
            }}
          >
            {team.score ?? '—'}
          </span>
        </Link>
      ))}

      {tie.legs.length > 1 && (
        <div
          style={{
            display: 'flex',
            gap: 6,
            padding: '6px 11px',
            borderTop: '1px solid var(--fm-border-subtle)',
            background: 'var(--fm-card)',
            flexWrap: 'wrap',
          }}
        >
          {tie.legs.map((leg, idx) => (
            <Link
              key={leg.id}
              to={`/match/${leagueSlug}/${leg.id}`}
              className="mono"
              style={{
                fontSize: 10.5,
                padding: '2px 7px',
                borderRadius: 999,
                background: 'var(--fm-card-elevated)',
                border: '1px solid var(--fm-border-subtle)',
                color: 'var(--fm-text-secondary)',
                textDecoration: 'none',
              }}
            >
              L{idx + 1}: {leg.state === 'pre' ? 'TBD' : `${leg.home.score ?? 0}-${leg.away.score ?? 0}`}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function KnockoutBracket({
  leagueSlug,
  seasonDisplay,
  rounds,
}: {
  leagueSlug: string;
  seasonDisplay: string;
  rounds: KnockoutRound[];
}) {
  if (rounds.length === 0) {
    return (
      <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-secondary)', fontSize: 13.5 }}>
        No knockout bracket fixtures found for this season yet. Try selecting an earlier season (for example, 2024/25) in the Season dropdown above.
      </div>
    );
  }

  return (
    <div className="fm-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          borderBottom: '1px solid var(--fm-border-subtle)',
          background: 'var(--fm-card-elevated)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Trophy size={16} style={{ color: 'var(--fm-live)' }} />
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
            Knockout Bracket — {seasonDisplay}
          </h2>
        </div>
        <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
          {rounds.length} rounds · Click any tie for match stats &amp; lineups
        </span>
      </div>

      <div style={{ overflowX: 'auto', padding: '18px 18px 22px' }}>
        {(() => {
          const finalRound = rounds[rounds.length - 1];
          const earlierRounds = rounds.slice(0, -1);

          type BracketColumn = {
            key: string;
            label: string;
            detail?: string;
            ties: KnockoutTie[];
            side: 'left' | 'center' | 'right';
          };

          const leftColumns: BracketColumn[] = earlierRounds.map((round) => ({
            key: `left-${round.value}-${round.label}`,
            label: round.label,
            detail: round.detail,
            ties: round.ties.slice(0, Math.ceil(round.ties.length / 2)),
            side: 'left',
          }));

          const centerColumn: BracketColumn = {
            key: `center-${finalRound.value}-${finalRound.label}`,
            label: finalRound.label,
            detail: finalRound.detail,
            ties: finalRound.ties,
            side: 'center',
          };

          const rightColumns: BracketColumn[] = [...earlierRounds]
            .reverse()
            .map((round) => ({
              key: `right-${round.value}-${round.label}`,
              label: round.label,
              detail: round.detail,
              ties: round.ties.slice(Math.ceil(round.ties.length / 2)),
              side: 'right',
            }));

          const columns = [...leftColumns, centerColumn, ...rightColumns];

          return (
            <div
              style={{
                display: 'grid',
                gridAutoFlow: 'column',
                gridAutoColumns: 'minmax(245px, 1fr)',
                gap: 24,
                alignItems: 'stretch',
                minWidth: columns.length * 265,
              }}
            >
              {columns.map((col) => (
                <div
                  key={col.key}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      marginBottom: 14,
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--fm-border-subtle)',
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: col.side === 'center' ? 'center' : 'space-between',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: col.side === 'center' ? 'var(--fm-live)' : 'var(--fm-text)',
                      }}
                    >
                      {col.label}
                    </span>
                    {col.detail && (
                      <span className="mono" style={{ fontSize: 11, color: 'var(--fm-text-muted)' }}>
                        {col.detail}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-around',
                      gap: 14,
                      paddingRight: col.side === 'left' ? 8 : 0,
                      paddingLeft: col.side === 'right' ? 8 : 0,
                      borderRight:
                        col.side === 'left' ? '1px dashed var(--fm-border)' : 'none',
                      borderLeft:
                        col.side === 'right' ? '1px dashed var(--fm-border)' : 'none',
                    }}
                  >
                    {col.ties.map((tie) => (
                      <TieCard key={tie.id} tie={tie} leagueSlug={leagueSlug} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
