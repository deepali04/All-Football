import { Link } from 'react-router-dom';
import { MatchCard } from '../components/MatchCard';
import { useAppSelector } from '../store/hooks';

export function FollowingPage() {
  const profile = useAppSelector((s) => s.user.profile);
  const { entities, ids } = useAppSelector((s) => s.matches);

  const followedTeamIds = profile?.followedTeamIds ?? [];
  const followedMatchIds = ids.filter((id) => {
    const m = entities[id];
    if (!m) return false;
    return followedTeamIds.includes(m.homeTeam.id) || followedTeamIds.includes(m.awayTeam.id);
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title serif">Following Feed</h1>
          <p className="page-subtitle">
            Tracking {followedTeamIds.length} clubs and {profile?.followedPlayerIds.length ?? 0} players across live European competitions.
          </p>
        </div>

        <Link to="/explorer" className="btn sm" style={{ textDecoration: 'none' }}>
          Manage Follows in Explorer
        </Link>
      </div>

      {followedMatchIds.length === 0 ? (
        <div className="surface-card" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          None of your followed clubs are currently in an active fixture. Star clubs from the Standings or Explorer tabs to follow their live feeds here.
        </div>
      ) : (
        <div className="match-grid">
          {followedMatchIds.map((id) => (
            <MatchCard key={id} matchId={id} />
          ))}
        </div>
      )}
    </div>
  );
}
