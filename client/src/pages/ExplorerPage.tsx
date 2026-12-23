import { useLazyQuery } from '@apollo/client';
import { useEffect, useState } from 'react';
import { SEARCH_ALL } from '../graphql/operations';
import type { SearchResults } from '../types/football';

export function ExplorerPage() {
  const [query, setQuery] = useState('Arsenal');
  const [runSearch, { data, loading }] = useLazyQuery<{ search: SearchResults }>(SEARCH_ALL);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        void runSearch({ variables: { query: query.trim() } });
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, runSearch]);

  const results = data?.search;

  return (
    <div>
      <h1 className="serif" style={{ margin: '0 0 12px', fontSize: 30, fontWeight: 600 }}>
        Club &amp; Player Explorer
      </h1>
      <input
        id="explorer-search-input"
        className="input"
        type="search"
        placeholder="Search clubs, players, nationalities (e.g. Saka, Madrid, Bayern)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: '100%', maxWidth: 460, marginBottom: 20 }}
      />

      {loading && <div className="surface-card">Searching database...</div>}

      {results && (
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="surface-card">
            <h2 style={{ margin: '0 0 10px', fontSize: 16 }}>Clubs ({results.teams.length})</h2>
            <div className="card-grid">
              {results.teams.map((t) => (
                <div key={t.id} style={{ padding: 10, border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                  <div style={{ fontWeight: 600 }}>{t.name}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {t.leagueName} · {t.venueName} · {t.managerName}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface-card">
            <h2 style={{ margin: '0 0 10px', fontSize: 16 }}>Players ({results.players.length})</h2>
            <div className="card-grid">
              {results.players.map((p) => (
                <div key={p.id} style={{ padding: 10, border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                  <div style={{ fontWeight: 600 }}>{p.name} ({p.position})</div>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {p.teamName} · {p.goals}G / {p.assists}A · Rating {p.rating}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
