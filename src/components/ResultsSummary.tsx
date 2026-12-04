import type { Submission, SubmissionItem, Question } from '../../shared/types.ts';
import { formatDuration, skillBreakdown } from '../utils.ts';
import { useT } from '../i18n.tsx';
import type { StringKey } from '../strings.ts';

interface Props {
  submission: Submission;
  items: SubmissionItem[];
  questions: Question[];
}

const SKILL_KEYS: Record<string, StringKey> = {
  vocabulary: 'skill.vocabulary',
  listening: 'skill.listening',
  reading: 'skill.reading',
  grammar: 'skill.grammar',
  writing: 'skill.writing',
};

export default function ResultsSummary({ submission, items, questions }: Props) {
  const t = useT();
  const breakdown = skillBreakdown(questions, items).filter((b) => b.total > 0);
  const circumference = 2 * Math.PI * 34;

  return (
    <section className="rounded-2xl border border-line bg-surface p-7 shadow-card">
      <div className="flex flex-wrap items-center gap-6">
        <div className="relative h-[84px] w-[84px] shrink-0">
          <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
            <circle cx="42" cy="42" r="34" fill="none" stroke="var(--color-subtle)" strokeWidth="7" />
            <circle
              cx="42"
              cy="42"
              r="34"
              fill="none"
              stroke="var(--color-accent-warm)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - submission.scorePercent / 100)}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-display text-xl font-semibold text-ink">{submission.scorePercent}%</span>
          </div>
        </div>

        <div className="min-w-0">
          <h2 className="font-display text-[1.4rem] font-semibold text-ink">{t('results.title')}</h2>
          <p className="mt-1 text-umber">
            <span className="font-semibold text-ink">
              {submission.correctCount} / {submission.objectiveTotal}
            </span>{' '}
            {t('results.correct')} {formatDuration(submission.durationSeconds)}
          </p>
          {breakdown.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {breakdown.map((b) => (
                <span
                  key={b.skill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 text-[13px] text-umber"
                >
                  {SKILL_KEYS[b.skill] ? t(SKILL_KEYS[b.skill]) : b.skill}
                  <span className="font-semibold text-ink">
                    {b.correct}/{b.total}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {submission.tutorFeedback && (
        <div className="mt-5 rounded-xl border border-accent-warm/50 bg-accent-soft px-5 py-4">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-accent">{t('results.tutorFeedback')}</p>
          <p className="text-[15px] leading-relaxed text-ink whitespace-pre-wrap">{submission.tutorFeedback}</p>
        </div>
      )}
    </section>
  );
}
