import { useEffect, useState } from 'react';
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

  useEffect(() => {
    setFailed(false);
  }, [src]);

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

function toDarkCrestUrl(logo?: string): string | undefined {
  if (!logo) return undefined;
  if (logo.includes('/i/teamlogos/soccer/500/')) {
    return logo.replace('/i/teamlogos/soccer/500/', '/i/teamlogos/soccer/500-dark/');
  }
  return undefined;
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
  const theme = useAppSelector((s) => s.ui.theme);
  const darkVariant = theme === 'dark' ? toDarkCrestUrl(logo) : undefined;
  const [darkFailed, setDarkFailed] = useState(false);
  const [lightFailed, setLightFailed] = useState(false);

  useEffect(() => {
    setDarkFailed(false);
    setLightFailed(false);
  }, [logo, theme]);

  const activeSrc = darkVariant && !darkFailed ? darkVariant : !lightFailed ? logo : undefined;

  if (!activeSrc) {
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
      src={activeSrc}
      alt={name}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
      onError={() => {
        if (darkVariant && !darkFailed) {
          setDarkFailed(true);
        } else {
          setLightFailed(true);
        }
      }}
    />
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PlayerAvatar({
  src,
  name,
  size = 32,
}: {
  src?: string | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className="mono"
        aria-label={name}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'var(--fm-card-elevated)',
          border: '1px solid var(--fm-border)',
          color: 'var(--fm-text-secondary)',
          display: 'inline-grid',
          placeItems: 'center',
          fontSize: Math.max(10, Math.round(size * 0.35)),
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        objectPosition: 'top center',
        background: 'var(--fm-card-elevated)',
        border: '1px solid var(--fm-border-subtle)',
        flexShrink: 0,
      }}
      onError={() => setFailed(true)}
    />
  );
}
