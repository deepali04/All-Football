import { useMutation } from '@apollo/client';
import { CREATE_PREDICTION } from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { upsertPrediction } from '../store/slices/userSlice';
import type { Prediction, PredictionPick } from '../types/football';

export function PredictionsPage() {
  const dispatch = useAppDispatch();
  const { entities, ids } = useAppSelector((s) => s.matches);
  const { activeUserId, profile, predictions } = useAppSelector((s) => s.user);
  const [createPrediction] = useMutation<{ createPrediction: Prediction }>(CREATE_PREDICTION);

  const liveList = ids
    .map((id) => entities[id])
    .filter((m) => m && m.status !== 'FT')
    .slice(0, 8);

  const handlePick = async (matchId: string, pick: PredictionPick) => {
    const res = await createPrediction({
      variables: {
        input: { userId: activeUserId, matchId, pick, stakeCoins: 25 },
      },
    });
    if (res.data?.createPrediction) {
      dispatch(upsertPrediction(res.data.createPrediction));
    }
  };

  return (
    <div>
      <h1 className="serif" style={{ margin: '0 0 6px', fontSize: 30, fontWeight: 600 }}>
        Predictions Arena
      </h1>
      <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: 14 }}>
        Balance: <strong className="mono">{profile?.coins ?? 0} coins</strong> · Pro tier unlocks at 200 coins.
      </p>

      <div className="card-grid" style={{ marginBottom: 24 }}>
        {liveList.map((m) => (
          <div key={m.id} className="surface-card">
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
              {m.leagueName} · {m.minute}&apos;
            </div>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>
              {m.homeTeam.shortName} {m.homeScore} – {m.awayScore} {m.awayTeam.shortName}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn" onClick={() => void handlePick(m.id, 'HOME')}>
                Home
              </button>
              <button type="button" className="btn" onClick={() => void handlePick(m.id, 'DRAW')}>
                Draw
              </button>
              <button type="button" className="btn" onClick={() => void handlePick(m.id, 'AWAY')}>
                Away
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="surface-card">
        <h2 style={{ margin: '0 0 10px', fontSize: 16 }}>Your Predictions ({predictions.length})</h2>
        {predictions.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13.5 }}>
            Pick a live match outcome above to place your first prediction.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {predictions.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <span>{p.homeTeamName} vs {p.awayTeamName}</span>
                <span className="mono">{p.pick} · {p.status} (+{p.potentialReward})</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
