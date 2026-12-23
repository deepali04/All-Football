import { useAppSelector } from '../store/hooks';

export function FollowingPage() {
  const profile = useAppSelector((s) => s.user.profile);
  const { entities, ids } = useAppSelector((s) => s.matches);

  const followedIds = profile?.followedTeamIds ?? [];
  const followedMatches = ids
    .map((id) => entities[id])
    .filter(
      (m) =>
        m && (followedIds.includes(m.homeTeam.id) || followedIds.includes(m.awayTeam.id)),
    );

  return (
    <div>
      <h1 className="serif" style={{ margin: '0 0 6px', fontSize: 30, fontWeight: 600 }}>
        Following
      </h1>
      <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: 14 }}>
        Tracking {followedIds.length} followed clubs across active European fixtures.
      </p>

      <div className="card-grid">
        {followedMatches.map((m) => (
          <article key={m.id} className="surface-card">
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
              {m.leagueName} · {m.status === 'LIVE' ? `${m.minute}'` : m.status}
            </div>
            <div style={{ fontWeight: 600 }}>
              {m.homeTeam.shortName} {m.homeScore} – {m.awayScore} {m.awayTeam.shortName}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
