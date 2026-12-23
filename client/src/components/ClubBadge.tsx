import { useState } from 'react';
import type { TeamRef } from '../types/football';

export function ClubBadge({
  team,
  size = 26,
}: {
  team: Pick<TeamRef, 'code' | 'name' | 'primaryColor' | 'crestUrl'>;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (team.crestUrl && !imgFailed) {
    return (
      <span
        className="club-badge"
        style={{
          width: size,
          height: size,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <img
          src={team.crestUrl}
          alt={team.name}
          style={{ width: size - 6, height: size - 6 }}
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className="club-badge mono"
      style={{
        width: size,
        height: size,
        background: team.primaryColor,
        fontSize: size >= 36 ? 12 : 9.5,
      }}
      title={team.name}
    >
      {team.code.slice(0, 3)}
    </span>
  );
}
