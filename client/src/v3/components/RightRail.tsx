import { ExternalLink, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import { formatRelativeTime } from '../dateUtils';
import type { RealNewsArticle } from '../types';
import { PlayerAvatar, TeamCrest } from './Logos';

export function RightRail() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const follows = useAppSelector((s) => s.account.follows);

  const [articles, setArticles] = useState<RealNewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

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

  const heroArticle = articles[0];
  const listArticles = articles.slice(1, 5);
  const hasFollows = follows.teams.length > 0 || follows.players.length > 0;

  return (
    <aside className="fm-right-rail" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Following Clubs & Players (Before News) */}
      <section className="fm-card">
        <div className="fm-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Star size={14} color="var(--fm-accent)" fill={hasFollows ? 'var(--fm-accent)' : 'none'} />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Following</h2>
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
            {hasFollows ? 'Manage ›' : 'Explore ›'}
          </Link>
        </div>

        {!hasFollows ? (
          <div style={{ padding: '14px 16px', fontSize: 13, color: 'var(--fm-text-secondary)', lineHeight: 1.5 }}>
            {user ? (
              <span>
                No followed clubs yet.{' '}
                <Link to="/following" style={{ color: 'var(--fm-accent)', fontWeight: 600, textDecoration: 'none' }}>
                  Pick your teams
                </Link>{' '}
                to track them here.
              </span>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span>Sign in to sync your favorite clubs.</span>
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
            {follows.teams.slice(0, 6).map((team) => (
              <Link
                key={`${team.leagueSlug}-${team.teamId}`}
                to={`/team/${team.leagueSlug}/${team.teamId}`}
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
                <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                  <TeamCrest logo={team.teamLogo} name={team.teamName} size={22} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {team.teamName}
                  </span>
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>Club ›</span>
              </Link>
            ))}

            {follows.players.slice(0, 4).map((pl) => (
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
                <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                  <PlayerAvatar name={pl.playerName} size={22} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {pl.playerName}
                  </span>
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>{pl.teamName || 'Player'}</span>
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
