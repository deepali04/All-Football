import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface DatePickerPopoverProps {
  /** YYYYMMDD */
  selectedYmd: string;
  label: string;
  onSelect: (ymd: string) => void;
}

function parseYmd(ymd: string): { year: number; month: number; day: number } {
  const year = Number(ymd.slice(0, 4)) || new Date().getFullYear();
  const month = (Number(ymd.slice(4, 6)) || 1) - 1;
  const day = Number(ymd.slice(6, 8)) || 1;
  return { year, month, day };
}

function toYmd(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}${mm}${dd}`;
}

function todayYmd(): string {
  const now = new Date();
  return toYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function DatePickerPopover({
  selectedYmd,
  label,
  onSelect,
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const parsed = parseYmd(selectedYmd);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      const p = parseYmd(selectedYmd);
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [open, selectedYmd]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const cells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const result: Array<{
      ymd: string;
      day: number;
      inMonth: boolean;
    }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      result.push({ ymd: toYmd(prevYear, prevMonth, d), day: d, inMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      result.push({ ymd: toYmd(viewYear, viewMonth, d), day: d, inMonth: true });
    }

    const remaining = 42 - result.length;
    for (let d = 1; d <= remaining; d++) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      result.push({ ymd: toYmd(nextYear, nextMonth, d), day: d, inMonth: false });
    }

    return result;
  }, [viewYear, viewMonth]);

  const today = todayYmd();

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        className="fm-date-label-wrap"
        title="Pick a matchday"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'inherit',
          cursor: 'pointer',
          font: 'inherit',
        }}
      >
        <Calendar size={15} style={{ color: 'var(--fm-text-secondary)' }} />
        <span>{label}</span>
        <ChevronDown
          size={15}
          style={{
            color: 'var(--fm-text-secondary)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
          }}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose matchday"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            width: 286,
            background: 'var(--fm-card-elevated)',
            border: '1px solid var(--fm-border)',
            borderRadius: 14,
            boxShadow: '0 18px 42px rgba(0, 0, 0, 0.55)',
            padding: 14,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <button
              type="button"
              className="fm-circle-btn"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              style={{ width: 28, height: 28 }}
            >
              <ChevronLeft size={14} />
            </button>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fm-text)' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              className="fm-circle-btn"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              style={{ width: 28, height: 28 }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
              marginBottom: 6,
              textAlign: 'center',
            }}
          >
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--fm-text-muted)',
                  padding: '2px 0',
                }}
              >
                {wd}
              </span>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
            }}
          >
            {cells.map((cell) => {
              const isSelected = cell.ymd === selectedYmd;
              const isToday = cell.ymd === today;
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => {
                    onSelect(cell.ymd);
                    setOpen(false);
                  }}
                  style={{
                    height: 32,
                    borderRadius: 8,
                    border: isToday && !isSelected ? '1px solid var(--fm-live)' : '1px solid transparent',
                    background: isSelected ? 'var(--fm-live)' : 'transparent',
                    color: isSelected
                      ? '#04120c'
                      : cell.inMonth
                        ? 'var(--fm-text)'
                        : 'var(--fm-text-muted)',
                    fontWeight: isSelected || isToday ? 800 : 500,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    opacity: cell.inMonth ? 1 : 0.45,
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--fm-border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                onSelect(today);
                setOpen(false);
              }}
              style={{
                background: 'var(--fm-live-soft)',
                color: 'var(--fm-live)',
                border: '1px solid rgba(16, 185, 129, 0.28)',
                borderRadius: 8,
                padding: '4px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
