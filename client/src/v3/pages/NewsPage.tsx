import { ExternalLink, Newspaper } from 'lucide-react';
import { useEffect, useState } from 'react';
import { v3Api } from '../api';
import { formatRelativeTime } from '../dateUtils';
import type { RealNewsArticle } from '../types';

const NEWS_FILTERS = [
  { slug: 'all', label: 'All Football' },
  { slug: 'eng.1', label: 'Premier League' },
  { slug: 'usa.1', label: 'MLS' },
  { slug: 'uefa.champions', label: 'Champions League' },
  { slug: 'esp.1', label: 'LaLiga' },
  { slug: 'ita.1', label: 'Serie A' },
  { slug: 'ger.1', label: 'Bundesliga' },
  { slug: 'fra.1', label: 'Ligue 1' },
];

export function NewsPage() {
  const [league, setLeague] = useState('all');
  const [articles, setArticles] = useState<RealNewsArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    v3Api
      .getNews(league)
      .then((res) => {
        if (!cancelled) setArticles(res.articles);
      })
      .catch(() => {
        if (!cancelled) setArticles([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [league]);

  return (
    <div className="fm-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="fm-card fm-card-pad">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Newspaper size={22} />
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Football News</h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {NEWS_FILTERS.map((f) => (
            <button
              key={f.slug}
              type="button"
              className={`fm-pill ${league === f.slug ? 'active' : ''}`}
              onClick={() => setLeague(f.slug)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)' }}>
          Loading live headlines...
        </div>
      ) : articles.length === 0 ? (
        <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-secondary)' }}>
          No recent articles available for this competition.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 16,
          }}
        >
          {articles.map((art) => (
            <a
              key={art.id}
              href={art.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fm-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                textDecoration: 'none',
                color: 'var(--fm-text)',
              }}
            >
              {art.imageUrl && (
                <img
                  src={art.imageUrl}
                  alt={art.headline}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
                  loading="lazy"
                />
              )}
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, lineHeight: 1.35 }}>
                  {art.headline}
                </h2>
                {art.description && (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--fm-text-secondary)', lineHeight: 1.5 }}>
                    {art.description}
                  </p>
                )}
                <div
                  className="fm-news-meta"
                  style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6, paddingTop: 6 }}
                >
                  <span>{art.source}</span>
                  <span>·</span>
                  <span>{formatRelativeTime(art.publishedIso)}</span>
                  <ExternalLink size={12} style={{ marginLeft: 'auto' }} />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
