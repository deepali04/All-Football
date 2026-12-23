export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function toInputDate(ymd: string): string {
  if (ymd.length !== 8) return '';
  return `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
}

export function fromInputDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

export function parseYmd(ymd: string): Date {
  const y = Number(ymd.slice(0, 4));
  const m = Number(ymd.slice(4, 6)) - 1;
  const d = Number(ymd.slice(6, 8));
  return new Date(y, m, d);
}

export function shiftYmd(ymd: string, deltaDays: number): string {
  const dt = parseYmd(ymd);
  dt.setDate(dt.getDate() + deltaDays);
  return toYmd(dt);
}

export function formatDateHeading(ymd: string): string {
  const today = toYmd(new Date());
  const yesterday = shiftYmd(today, -1);
  const tomorrow = shiftYmd(today, 1);

  if (ymd === today) return 'Today';
  if (ymd === yesterday) return 'Yesterday';
  if (ymd === tomorrow) return 'Tomorrow';

  return parseYmd(ymd).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatKickoffTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'TBD';
  return dt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatShortMatchDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatSeasonLabel(season: number, leagueSlug: string): string {
  // Calendar-year leagues: MLS, Brasileirão, FIFA World Cup
  if (leagueSlug === 'usa.1' || leagueSlug === 'bra.1' || leagueSlug === 'fifa.world') {
    return `${season} Season`;
  }
  const nextShort = String((season + 1) % 100).padStart(2, '0');
  return `${season}/${nextShort}`;
}
