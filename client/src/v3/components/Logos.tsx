import { useState } from 'react';
import { useAppSelector } from '../../store/hooks';

export function LeagueLogo({
  logoLight,
  logoDark,
  name,
  size = 20,
}: {
  logoLight: string;
  logoDark: string;
  name: string;
  size?: number;
}) {
  const theme = useAppSelector((s) => s.ui.theme);
  const [failed, setFailed] = useState(false);
  const src = theme === 'dark' ? (logoDark || logoLight) : (logoLight || logoDark);

  if (!src || failed) {
    return (
      <span
        className="mono"
        style={{
          width: size,
          height: size,
          borderRadius: 5,
          background: 'var(--fm-card-elevated)',
          border: '1px solid var(--fm-border)',
          display: 'inline-grid',
          placeItems: 'center',
          fontSize: 9,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
      onError={() => setFailed(true)}
    />
  );
}

export function TeamCrest({
  logo,
  name,
  abbreviation,
  size = 22,
}: {
  logo?: string;
  name: string;
  abbreviation?: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);

  if (!logo || failed) {
    return (
      <span
        className="mono"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'var(--fm-card-elevated)',
          border: '1px solid var(--fm-border)',
          display: 'inline-grid',
          placeItems: 'center',
          fontSize: Math.max(8, Math.round(size * 0.36)),
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {(abbreviation || name).slice(0, 3).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={logo}
      alt={name}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
      onError={() => setFailed(true)}
    />
  );
}
