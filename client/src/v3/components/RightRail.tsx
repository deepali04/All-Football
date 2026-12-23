import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { v3Api } from '../api';
import { formatRelativeTime } from '../dateUtils';
import type { RealLeagueStandingsResponse, RealNewsArticle } from '../types';
import { LeagueLogo, TeamCrest } from './Logos';

const MINI_TABLE_SLUGS = [
  'eng.1',
  'usa.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'uefa.champions',
] as const;

export function RightRail() {
  const [articles, setArticles] = useState<RealNewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

  const [tableIdx, setTableIdx] = useState(0);
  const [standingsCache, setStandingsCache] = useState<Record<string, RealLeagueStandingsResponse>>(
    {},
  );
  const [tableLoading, setTableLoading] = useState(false);

  const activeSlug = MINI_TABLE_SLUGS[tableIdx];
  const activeStandings = standingsCache[activeSlug];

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
    if (standingsCache[activeSlug]) return;
    let cancelled = false;
    setTableLoading(true);
    v3Api
      .getStandings(activeSlug)
      .then((res) => {
        if (!cancelled) {
          setStandingsCache((prev) => ({ ...prev, [activeSlug]: res }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTableLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSlug, standingsCache]);

  const heroArticle = articles[0];
  const listArticles = articles.slice(1, 5);
  const firstGroup = activeStandings?.groups[0];

  return (
    <aside className="fm-right-rail" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
              color: 'var(--fm-live)',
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

      {/* Mini Standings Carousel (incl. Premier League & MLS) */}
      <section className="fm-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px 10px',
            borderBottom: '1px solid var(--fm-border-subtle)',
          }}
        >
          <Link
            to={`/league/${activeSlug}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 9,
              textDecoration: 'none',
              color: 'var(--fm-text)',
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            {activeStandings && (
              <LeagueLogo
                logoLight={activeStandings.logoLight}
                logoDark={activeStandings.logoDark}
                name={activeStandings.leagueName}
                size={20}
              />
            )}
            <span>{activeStandings?.leagueName ?? 'Standings'}</span>
          </Link>

          <Link
            to={`/league/${activeSlug}`}
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--fm-text-secondary)',
              textDecoration: 'none',
            }}
          >
            Full table ›
          </Link>
        </div>

        {firstGroup && activeStandings && activeStandings.groups.length > 1 && (
          <div
            style={{
              padding: '7px 16px 0',
              fontSize: 11.5,
              fontWeight: 600,
              color: 'var(--fm-text-muted)',
            }}
          >
            {firstGroup.groupName} ({firstGroup.seasonDisplay})
          </div>
        )}

        {tableLoading && !firstGroup ? (
          <div style={{ padding: '20px 16px', fontSize: 13, color: 'var(--fm-text-muted)' }}>
            Loading table...
          </div>
        ) : firstGroup ? (
          <table className="fm-table">
            <thead>
              <tr>
                <th style={{ width: 38 }}>#</th>
                <th>Team</th>
                <th className="num">PL</th>
                <th className="num">GD</th>
                <th className="num">PTS</th>
              </tr>
            </thead>
            <tbody>
              {firstGroup.entries.slice(0, 6).map((row) => (
                <tr key={row.teamId}>
                  <td
                    className="mono"
                    style={{ fontSize: 12, color: 'var(--fm-text-secondary)', whiteSpace: 'nowrap' }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          width: 3,
                          height: 14,
                          borderRadius: 2,
                          background: row.noteColor || 'transparent',
                          flexShrink: 0,
                        }}
                      />
                      <span>{row.rank}</span>
                    </span>
                  </td>
                  <td>
                    <Link
                      to={`/team/${activeSlug}/${row.teamId}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        textDecoration: 'none',
                        color: 'var(--fm-text)',
                        fontWeight: 600,
                        fontSize: 12.5,
                      }}
                    >
                      <TeamCrest
                        logo={row.logo}
                        name={row.teamName}
                        abbreviation={row.abbreviation}
                        size={18}
                      />
                      <span>{row.shortName || row.teamName}</span>
                    </Link>
                  </td>
                  <td className="num mono" style={{ fontSize: 12 }}>
                    {row.played}
                  </td>
                  <td className="num mono" style={{ fontSize: 12 }}>
                    {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="num mono" style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: '18px 16px', fontSize: 13, color: 'var(--fm-text-muted)' }}>
            Standings unavailable right now.
          </div>
        )}

        {/* Carousel Pagination */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderTop: '1px solid var(--fm-border-subtle)',
          }}
        >
          <button
            type="button"
            className="fm-circle-btn"
            style={{ width: 28, height: 28 }}
            aria-label="Previous league table"
            onClick={() =>
              setTableIdx((i) => (i - 1 + MINI_TABLE_SLUGS.length) % MINI_TABLE_SLUGS.length)
            }
          >
            <ChevronLeft size={14} />
          </button>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {MINI_TABLE_SLUGS.map((slug, idx) => (
              <button
                key={slug}
                type="button"
                aria-label={`Show ${slug} table`}
                onClick={() => setTableIdx(idx)}
                style={{
                  width: idx === tableIdx ? 16 : 6,
                  height: 6,
                  borderRadius: 999,
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  background: idx === tableIdx ? 'var(--fm-text)' : 'var(--fm-border)',
                  transition: 'width 140ms ease, background 140ms ease',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            className="fm-circle-btn"
            style={{ width: 28, height: 28 }}
            aria-label="Next league table"
            onClick={() => setTableIdx((i) => (i + 1) % MINI_TABLE_SLUGS.length)}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </section>
    </aside>
  );
}
