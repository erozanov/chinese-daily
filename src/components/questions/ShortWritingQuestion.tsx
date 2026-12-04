import type { Question, SubmissionItem } from '../../../shared/types.ts';
import { StatusBadge } from './QuestionChrome.tsx';
import { countChars } from '../../utils.ts';
import { useT } from '../../i18n.tsx';

interface Props {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  review: SubmissionItem | null;
}

export default function ShortWritingQuestion({ question, value, onChange, review }: Props) {
  const t = useT();
  const text = typeof value === 'string' ? value : '';
  const locked = review !== null;
  const chars = countChars(text);
  const min = question.minChars ?? 0;
  const max = question.suggestedMaxChars ?? 0;
  const inRange = chars >= min;

  return (
    <div>
      {!locked ? (
        <>
          <textarea
            value={text}
            onChange={(e) => onChange(e.target.value)}
            rows={5}
            lang="zh-Hant"
            placeholder={t('q.writingPlaceholder')}
            className="w-full rounded-xl border border-line-strong bg-surface px-4 py-3 font-display text-[1.05rem] leading-relaxed text-ink placeholder:text-muted/70 focus:border-accent transition-colors resize-y"
          />
          <div className="mt-1.5 flex items-center justify-between text-[13px]">
            <span className="text-muted">{t('q.imeOrTiles')}</span>
            <span className={inRange ? 'text-sage font-medium' : 'text-muted'}>
              {chars} / {min}–{max} {t('q.chars')}
            </span>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-subtle/60 px-4 py-3">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('q.yourAnswer')}</p>
            <p className="font-display text-[1.05rem] leading-relaxed text-ink whitespace-pre-wrap">{text || t('q.empty')}</p>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status="submitted_for_review" />
            <span className="text-[13px] text-muted">{chars} {t('q.chars')}</span>
          </div>

          {question.modelAnswer && (
            <div className="rounded-xl border border-sage-border bg-sage-bg px-4 py-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-sage">{t('q.modelAnswer')}</p>
              <p className="font-display text-[1.05rem] leading-relaxed text-ink">{question.modelAnswer}</p>
            </div>
          )}

          {question.selfCheckCriteria && question.selfCheckCriteria.length > 0 && (
            <div className="rounded-xl border border-line bg-surface px-4 py-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('q.selfCheck')}</p>
              <ul className="space-y-1.5">
                {question.selfCheckCriteria.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-umber">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-warm" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {review.tutorNote ? (
            <div className="rounded-xl border border-accent-warm/50 bg-accent-soft px-4 py-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-accent">{t('q.tutorFeedback')}</p>
              <p className="text-sm leading-relaxed text-ink whitespace-pre-wrap">{review.tutorNote}</p>
            </div>
          ) : (
            <p className="text-[13px] text-muted">{t('q.tutorPending')}</p>
          )}
        </div>
      )}
    </div>
  );
}
