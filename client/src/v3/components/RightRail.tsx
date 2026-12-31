import { ExternalLink, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import { formatRelativeTime } from '../dateUtils';
import type { RealNewsArticle } from '../types';
import { PlayerAvatar } from './Logos';

export function RightRail() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const followedPlayers = useAppSelector((s) => s.account.follows.players);

  const [articles, setArticles] = useState<RealNewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [photoMap, setPhotoMap] = useState<Record<string, string | null>>({});

  useEffect(() => {
    let cancelled = false;
    setNewsLoading(true);
    v3Api
      .getNews('all')
      .then((res) => {
        if (!cancelled) setArticles(res.articles);
      })
      .catch(() => {
        if (!cancelled) setArticles([]);
      })
      .finally(() => {
        if (!cancelled) setNewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (followedPlayers.length === 0) return;
    let cancelled = false;
    v3Api
      .getPlayerPhotos(
        followedPlayers.map((pl) => ({ id: pl.playerId, name: pl.playerName })),
      )
      .then((res) => {
        if (!cancelled) setPhotoMap((prev) => ({ ...prev, ...res.photos }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [followedPlayers]);

  const heroArticle = articles[0];
  const listArticles = articles.slice(1, 5);

  return (
    <aside className="fm-right-rail" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Followed Players (in order of first followed, with photos) */}
      <section className="fm-card">
        <div className="fm-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Star
              size={14}
              color="var(--fm-accent)"
              fill={followedPlayers.length > 0 ? 'var(--fm-accent)' : 'none'}
            />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Followed Players</h2>
          </div>
          <Link
            to="/following"
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--fm-accent)',
              textDecoration: 'none',
            }}
          >
            {followedPlayers.length > 0 ? 'Manage ›' : 'Explore ›'}
          </Link>
        </div>

        {followedPlayers.length === 0 ? (
          <div style={{ padding: '14px 16px', fontSize: 13, color: 'var(--fm-text-secondary)', lineHeight: 1.5 }}>
            {user ? (
              <span>
                No followed players yet. Open any club squad and star players to track them here.
              </span>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span>Sign in to follow your favorite players.</span>
                <button
                  type="button"
                  className="fm-pill active"
                  onClick={() => dispatch(openAuthModal('Sign in to follow clubs and players across devices.'))}
                >
                  Sign in
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            {followedPlayers.map((pl) => (
              <Link
                key={pl.playerId}
                to={`/player/${pl.leagueSlug}/${pl.teamId}/${pl.playerId}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 16px',
                  textDecoration: 'none',
                  color: 'var(--fm-text)',
                  borderBottom: '1px solid var(--fm-border-subtle)',
                  fontSize: 13.5,
                  fontWeight: 600,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <PlayerAvatar src={photoMap[pl.playerId]} name={pl.playerName} size={30} />
                  <span style={{ minWidth: 0 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {pl.playerName}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {pl.teamName}{pl.position ? ` · ${pl.position}` : ''}
                    </div>
                  </span>
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', flexShrink: 0 }}>›</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Live Soccer News */}
      <section className="fm-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '15px 16px 10px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>News</h2>
          <Link
            to="/news"
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--fm-accent)',
              textDecoration: 'none',
            }}
          >
            See more
          </Link>
        </div>

        {newsLoading && (
          <div style={{ padding: '16px', fontSize: 13, color: 'var(--fm-text-muted)' }}>
            Loading live football news...
          </div>
        )}

        {!newsLoading && heroArticle && (
          <a
            href={heroArticle.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fm-news-hero"
          >
            {heroArticle.imageUrl && (
              <img
                src={heroArticle.imageUrl}
                alt={heroArticle.headline}
                className="fm-news-hero-img"
                loading="lazy"
              />
            )}
            <h3 className="fm-news-hero-title">{heroArticle.headline}</h3>
            <div className="fm-news-meta" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{heroArticle.source}</span>
              <span>·</span>
              <span>{formatRelativeTime(heroArticle.publishedIso)}</span>
              <ExternalLink size={11} style={{ marginLeft: 'auto' }} />
            </div>
          </a>
        )}

        {!newsLoading &&
          listArticles.map((art) => (
            <a
              key={art.id}
              href={art.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fm-news-item"
            >
              {art.imageUrl && (
                <img
                  src={art.imageUrl}
                  alt={art.headline}
                  className="fm-news-thumb"
                  loading="lazy"
                />
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    lineHeight: 1.35,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {art.headline}
                </div>
                <div className="fm-news-meta">
                  {art.source} · {formatRelativeTime(art.publishedIso)}
                </div>
              </div>
            </a>
          ))}
      </section>
    </aside>
  );
}
