import { Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KnockoutRound, KnockoutTie } from '../types';
import { TeamCrest } from './Logos';

const CARD_W = 98;
const CARD_H = 74;
const COL_GAP = 28;
const ROW_GAP = 14;
const HEADER_H = 28;
const PAD_X = 12;
const PAD_Y = 12;

function CompactTieNode({
  tie,
  leagueSlug,
  isFinal,
  x,
  y,
}: {
  tie: KnockoutTie;
  leagueSlug: string;
  isFinal?: boolean;
  x: number;
  y: number;
}) {
  const aCode = (tie.teamA.abbreviation || tie.teamA.shortName || tie.teamA.name).slice(0, 3).toUpperCase();
  const bCode = (tie.teamB.abbreviation || tie.teamB.shortName || tie.teamB.name).slice(0, 3).toUpperCase();
  const hasWinner = tie.teamA.winner || tie.teamB.winner;
  const tooltip = `${tie.teamA.name} vs ${tie.teamB.name} · ${tie.statusText}`;

  return (
    <Link
      to={`/match/${leagueSlug}/${tie.primaryEventId}`}
      title={tooltip}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: CARD_W,
        height: CARD_H,
        background: 'var(--fm-card-elevated)',
        border: isFinal
          ? '1.5px solid var(--fm-live)'
          : '1px solid var(--fm-border)',
        boxShadow: isFinal ? '0 0 18px var(--fm-live-soft)' : 'none',
        borderRadius: 10,
        padding: '7px 8px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        textDecoration: 'none',
        color: 'var(--fm-text)',
        zIndex: 2,
      }}
    >
      {/* Club Logos */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          width: '100%',
        }}
      >
        <TeamCrest
          logo={tie.teamA.logo}
          name={tie.teamA.name}
          abbreviation={aCode}
          size={22}
        />
        <TeamCrest
          logo={tie.teamB.logo}
          name={tie.teamB.name}
          abbreviation={bCode}
          size={22}
        />
      </div>

      {/* Compact 3-letter codes */}
      <div
        className="mono"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          fontSize: 10.5,
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        <span
          style={{
            color: tie.teamA.winner
              ? 'var(--fm-accent)'
              : hasWinner
                ? 'var(--fm-text-muted)'
                : 'var(--fm-text-secondary)',
            textDecoration: hasWinner && !tie.teamA.winner ? 'line-through' : 'none',
          }}
        >
          {aCode}
        </span>
        <span
          style={{
            color: tie.teamB.winner
              ? 'var(--fm-accent)'
              : hasWinner
                ? 'var(--fm-text-muted)'
                : 'var(--fm-text-secondary)',
            textDecoration: hasWinner && !tie.teamB.winner ? 'line-through' : 'none',
          }}
        >
          {bCode}
        </span>
      </div>

      {/* Scoreline */}
      <div
        className="mono"
        style={{
          fontSize: 12,
          fontWeight: 800,
          lineHeight: 1,
          color: isFinal || hasWinner ? 'var(--fm-text)' : 'var(--fm-text-secondary)',
        }}
      >
        {tie.teamA.score ?? '–'} <span style={{ opacity: 0.45 }}>-</span> {tie.teamB.score ?? '–'}
      </div>
    </Link>
  );
}

interface PositionedNode {
  tie: KnockoutTie;
  x: number;
  y: number;
  colIdx: number;
  isFinal?: boolean;
}

interface ConnectorPath {
  d: string;
  active: boolean;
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

  const finalRound = rounds[rounds.length - 1];
  const earlierRounds = rounds.slice(0, -1);

  const leftCols = earlierRounds.map((r) => ({
    key: `L-${r.value}-${r.label}`,
    label: r.label,
    ties: r.ties.slice(0, Math.ceil(r.ties.length / 2)),
  }));

  const rightCols = [...earlierRounds].reverse().map((r) => ({
    key: `R-${r.value}-${r.label}`,
    label: r.label,
    ties: r.ties.slice(Math.ceil(r.ties.length / 2)),
  }));

  const finalTie = finalRound.ties[0];
  const bronzeTie = finalRound.ties.length > 1 ? finalRound.ties[1] : undefined;

  const totalCols = leftCols.length + 1 + rightCols.length;
  const maxOuterCount = Math.max(
    1,
    ...leftCols.map((c) => c.ties.length),
    ...rightCols.map((c) => c.ties.length),
  );

  const bodyHeight = Math.max(
    240,
    maxOuterCount * CARD_H + Math.max(0, maxOuterCount - 1) * ROW_GAP,
  );
  const totalWidth = PAD_X * 2 + totalCols * CARD_W + Math.max(0, totalCols - 1) * COL_GAP;
  const totalHeight = PAD_Y * 2 + HEADER_H + bodyHeight + (bronzeTie ? 96 : 26);

  const nodes: PositionedNode[] = [];
  const paths: ConnectorPath[] = [];

  const getColX = (colIdx: number) => PAD_X + colIdx * (CARD_W + COL_GAP);

  const placeColumnTies = (ties: KnockoutTie[], colIdx: number): PositionedNode[] => {
    const count = ties.length;
    if (count === 0) return [];
    const slotH = bodyHeight / count;
    return ties.map((tie, i) => {
      const x = getColX(colIdx);
      const y = PAD_Y + HEADER_H + slotH * i + (slotH - CARD_H) / 2;
      const node: PositionedNode = { tie, x, y, colIdx };
      nodes.push(node);
      return node;
    });
  };

  const leftPlaced = leftCols.map((col, idx) => placeColumnTies(col.ties, idx));
  const centerColIdx = leftCols.length;
  const centerX = getColX(centerColIdx);
  const centerY = PAD_Y + HEADER_H + (bodyHeight - CARD_H) / 2 + 14;

  const finalNode: PositionedNode | null = finalTie
    ? { tie: finalTie, x: centerX, y: centerY, colIdx: centerColIdx, isFinal: true }
    : null;
  if (finalNode) nodes.push(finalNode);

  const rightPlaced = rightCols.map((col, idx) =>
    placeColumnTies(col.ties, centerColIdx + 1 + idx),
  );

  // Connect left columns inward -> center
  for (let c = 0; c < leftPlaced.length; c += 1) {
    const current = leftPlaced[c];
    const next = c + 1 < leftPlaced.length ? leftPlaced[c + 1] : finalNode ? [finalNode] : [];
    for (let i = 0; i < current.length; i += 1) {
      const src = current[i];
      const target = next[Math.floor(i / 2)] ?? next[0];
      if (!target) continue;
      const x1 = src.x + CARD_W;
      const y1 = src.y + CARD_H / 2;
      const x2 = target.x;
      const y2 = target.y + CARD_H / 2;
      const midX = (x1 + x2) / 2;
      const active = Boolean(src.tie.teamA.winner || src.tie.teamB.winner);
      paths.push({ d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`, active });
    }
  }

  // Connect right columns inward -> center
  for (let c = rightPlaced.length - 1; c >= 0; c -= 1) {
    const current = rightPlaced[c];
    const next = c - 1 >= 0 ? rightPlaced[c - 1] : finalNode ? [finalNode] : [];
    for (let i = 0; i < current.length; i += 1) {
      const src = current[i];
      const target = next[Math.floor(i / 2)] ?? next[0];
      if (!target) continue;
      const x1 = src.x;
      const y1 = src.y + CARD_H / 2;
      const x2 = target.x + CARD_W;
      const y2 = target.y + CARD_H / 2;
      const midX = (x1 + x2) / 2;
      const active = Boolean(src.tie.teamA.winner || src.tie.teamB.winner);
      paths.push({ d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`, active });
    }
  }

  const champion = finalTie?.teamA.winner
    ? finalTie.teamA
    : finalTie?.teamB.winner
      ? finalTie.teamB
      : null;

  const colHeaders = [
    ...leftCols.map((c, idx) => ({ key: c.key, label: c.label, x: getColX(idx), center: false })),
    { key: 'center-final', label: finalRound.label, x: centerX, center: true },
    ...rightCols.map((c, idx) => ({
      key: c.key,
      label: c.label,
      x: getColX(centerColIdx + 1 + idx),
      center: false,
    })),
  ];

  return (
    <div className="fm-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid var(--fm-border-subtle)',
          background: 'var(--fm-card-elevated)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Trophy size={16} style={{ color: 'var(--fm-live)' }} />
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
            Knockout Graph — {seasonDisplay}
          </h2>
        </div>
        <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
          {rounds.length} rounds · Click any tie for match stats
        </span>
      </div>

      <div style={{ overflowX: 'auto', padding: '10px 12px 16px' }}>
        <div
          style={{
            position: 'relative',
            width: totalWidth,
            height: totalHeight,
            margin: '0 auto',
          }}
        >
          {/* SVG Graph Links */}
          <svg
            width={totalWidth}
            height={totalHeight}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
          >
            {paths.map((p, idx) => (
              <path
                key={idx}
                d={p.d}
                fill="none"
                stroke={p.active ? 'var(--fm-live)' : 'rgba(148, 163, 184, 0.35)'}
                strokeWidth={p.active ? 2 : 1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>

          {/* Column Round Labels */}
          {colHeaders.map((h) => (
            <div
              key={h.key}
              style={{
                position: 'absolute',
                left: h.x,
                top: PAD_Y,
                width: CARD_W,
                textAlign: 'center',
                fontSize: 10.5,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: h.center ? 'var(--fm-accent)' : 'var(--fm-text-muted)',
              }}
            >
              {h.label}
            </div>
          ))}

          {/* Trophy & Champion above Final */}
          {finalNode && (
            <div
              style={{
                position: 'absolute',
                left: centerX - 10,
                top: Math.max(PAD_Y + HEADER_H, centerY - 68),
                width: CARD_W + 20,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                zIndex: 2,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'var(--fm-live-soft)',
                  border: '1px solid var(--fm-live)',
                }}
              >
                <Trophy size={14} style={{ color: 'var(--fm-accent)' }} />
                {champion && (
                  <TeamCrest
                    logo={champion.logo}
                    name={champion.name}
                    abbreviation={champion.abbreviation}
                    size={18}
                  />
                )}
              </div>
              {champion && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--fm-accent)',
                  }}
                >
                  {champion.shortName || champion.name}
                </span>
              )}
            </div>
          )}

          {/* Compact Club-Logo Match Nodes */}
          {nodes.map((n) => (
            <CompactTieNode
              key={`${n.colIdx}-${n.tie.id}`}
              tie={n.tie}
              leagueSlug={leagueSlug}
              isFinal={n.isFinal}
              x={n.x}
              y={n.y}
            />
          ))}

          {/* FINAL Pill under Final Node */}
          {finalNode && (
            <div
              style={{
                position: 'absolute',
                left: centerX,
                top: centerY + CARD_H + 6,
                width: CARD_W,
                textAlign: 'center',
                zIndex: 2,
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  fontSize: 9.5,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'var(--fm-live)',
                  color: 'var(--fm-live-text)',
                }}
              >
                FINAL
              </span>
            </div>
          )}

          {/* Optional 3rd-Place Tie */}
          {bronzeTie && (
            <>
              <CompactTieNode
                tie={bronzeTie}
                leagueSlug={leagueSlug}
                x={centerX}
                y={centerY + CARD_H + 34}
              />
              <div
                style={{
                  position: 'absolute',
                  left: centerX,
                  top: centerY + CARD_H * 2 + 40,
                  width: CARD_W,
                  textAlign: 'center',
                  zIndex: 2,
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: 9,
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'var(--fm-card-elevated)',
                    border: '1px solid var(--fm-border)',
                    color: 'var(--fm-text-secondary)',
                  }}
                >
                  3RD PLACE
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
