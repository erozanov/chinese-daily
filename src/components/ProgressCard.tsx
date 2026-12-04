import type { LevelProgress } from '../../shared/types.ts';
import { HSK_LEVELS } from '../utils.ts';
import { useT } from '../i18n.tsx';
import type { StringKey } from '../strings.ts';

const SKILLS: { key: keyof Pick<LevelProgress, 'readingScore' | 'listeningScore' | 'grammarScore' | 'vocabularyScore' | 'writingScore'>; labelKey: StringKey }[] = [
  { key: 'readingScore', labelKey: 'skill.reading' },
  { key: 'listeningScore', labelKey: 'skill.listening' },
  { key: 'grammarScore', labelKey: 'skill.grammar' },
  { key: 'vocabularyScore', labelKey: 'skill.vocabulary' },
  { key: 'writingScore', labelKey: 'skill.writing' },
];

export default function ProgressCard({ progress }: { progress: LevelProgress | null }) {
  const t = useT();
  if (!progress) return null;
  const pct = Math.max(0, Math.min(100, progress.overallProgress));

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 shadow-card">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-muted">{t('progress.title')}</h3>
        <span className="text-[12px] text-muted">{t('progress.updated')} {progress.updatedAt.slice(0, 10)}</span>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-[2rem] font-semibold leading-none text-ink">{progress.currentHsk}</span>
        <span className="text-sm text-umber">· {pct}% {t('progress.path')}</span>
      </div>

      {/* Milestone bar */}
      <div className="mt-5">
        <div className="relative h-2 rounded-full bg-subtle">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent-warm to-accent"
            style={{ width: `${pct}%` }}
          />
          {HSK_LEVELS.map((level, i) => {
            const pos = (i / (HSK_LEVELS.length - 1)) * 100;
            const reached = pct >= pos;
            return (
              <span
                key={level}
                className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                  reached ? 'border-accent bg-accent' : 'border-line-strong bg-surface'
                }`}
                style={{ left: `${pos}%` }}
                title={level}
              />
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[10.5px] font-medium text-muted">
          {HSK_LEVELS.map((level) => (
            <span key={level} className={level === progress.currentHsk ? 'text-accent font-semibold' : ''}>
              {level}
            </span>
          ))}
        </div>
      </div>

      {/* Sub-skill bars */}
      <div className="mt-6 space-y-2.5">
        {SKILLS.map(({ key, labelKey }) => (
          <div key={key} className="flex items-center gap-3">
            <span className="w-[86px] shrink-0 text-[13px] text-umber">{t(labelKey)}</span>
            <div className="h-1.5 flex-1 rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-accent-warm"
                style={{ width: `${Math.max(0, Math.min(100, progress[key]))}%` }}
              />
            </div>
            <span className="w-7 shrink-0 text-right text-[12px] tabular-nums text-muted">{progress[key]}</span>
          </div>
        ))}
      </div>

      {progress.tutorNote && (
        <p className="mt-5 border-t border-line pt-4 text-[13.5px] leading-relaxed text-umber">{progress.tutorNote}</p>
      )}
    </section>
  );
}
