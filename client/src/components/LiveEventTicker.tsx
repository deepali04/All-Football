import { useAppDispatch, useAppSelector } from '../store/hooks';
import { openMatchDrawer } from '../store/slices/uiSlice';

export function LiveEventTicker() {
  const dispatch = useAppDispatch();
  const recentEvents = useAppSelector((s) => s.matches.recentEvents);
  const entities = useAppSelector((s) => s.matches.entities);

  if (recentEvents.length === 0) return null;

  return (
    <div className="event-wire" aria-label="Live Match Event Feed">
      <span className="event-wire-label">Live Wire</span>
      <div className="event-wire-items">
        {recentEvents.slice(0, 8).map((ev) => {
          const match = entities[ev.matchId];
          const label =
            ev.type === 'GOAL'
              ? 'GOAL'
              : ev.type === 'RED_CARD'
                ? 'RED'
                : ev.type === 'YELLOW_CARD'
                  ? 'YC'
                  : ev.type === 'BIG_CHANCE'
                    ? 'CHANCE'
                    : ev.type === 'VAR_CHECK'
                      ? 'VAR'
                      : 'SUB';

          return (
            <button
              key={ev.id}
              type="button"
              className={`event-chip ${ev.type === 'GOAL' ? 'goal' : ''}`}
              onClick={() => dispatch(openMatchDrawer(ev.matchId))}
            >
              <span className="mono" style={{ fontWeight: 700 }}>
                {ev.minute}&apos;
              </span>
              <span>{label}</span>
              <span>{ev.playerName}</span>
              {match && (
                <span className="mono" style={{ opacity: 0.72 }}>
                  ({match.homeTeam.code} {match.homeScore}–{match.awayScore} {match.awayTeam.code})
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
