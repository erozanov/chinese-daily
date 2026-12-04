import { useMemo, useState } from 'react';
import type { CalendarMark } from '../../shared/types.ts';
import { useT } from '../i18n.tsx';

interface Props {
  marks: CalendarMark[];
  activeTaskId: string | null;
  onOpenTask: (taskId: string) => void;
}

export default function CalendarCard({ marks, activeTaskId, onOpenTask }: Props) {
  const t = useT();
  const MONTHS = t('calendar.months').split(',');
  const WEEKDAYS = t('calendar.weekdays').split(',');
  const today = new Date();
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const marksByDate = useMemo(() => {
    const map = new Map<string, CalendarMark>();
    for (const m of marks) map.set(m.date, m);
    return map;
  }, [marks]);

  const year = view.getFullYear();
  const month = view.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first offset
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;

  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }

  const todayStr = today.toLocaleDateString('en-CA');

  const shiftMonth = (delta: number) => setView(new Date(year, month + delta, 1));

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-muted">{t('calendar.title')}</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={t('calendar.prev')}
            className="rounded-md p-1.5 text-umber hover:bg-subtle transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={t('calendar.next')}
            className="rounded-md p-1.5 text-umber hover:bg-subtle transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>

      <p className="mt-1 font-display text-[1.15rem] font-semibold text-ink">
        {MONTHS[month]} {year}
      </p>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 text-[11px] font-medium text-muted">
            {d}
          </span>
        ))}
        {cells.map((date, i) => {
          if (!date) return <span key={`empty-${i}`} />;
          const mark = marksByDate.get(date);
          const dayNum = Number(date.slice(-2));
          const isToday = date === todayStr;
          const isActive = mark && mark.taskId === activeTaskId;

          if (mark) {
            return (
              <button
                key={date}
                type="button"
                onClick={() => onOpenTask(mark.taskId)}
                title={`${mark.taskTitle} — ${mark.scorePercent}%`}
                className={`flex h-8 items-center justify-center rounded-lg text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-accent text-white'
                    : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                }`}
              >
                {dayNum}
              </button>
            );
          }
          return (
            <span
              key={date}
              className={`flex h-8 items-center justify-center rounded-lg text-[13px] ${
                isToday ? 'border border-accent-warm text-ink font-medium' : 'text-muted'
              }`}
            >
              {dayNum}
            </span>
          );
        })}
      </div>

      {marks.length === 0 && (
        <p className="mt-3 text-[12.5px] text-muted">{t('calendar.empty')}</p>
      )}
    </section>
  );
}
