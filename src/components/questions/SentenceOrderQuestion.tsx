import type { Question, SubmissionItem } from '../../../shared/types.ts';
import { StatusBadge, ReviewDetail } from './QuestionChrome.tsx';
import RubyText from '../../ruby.tsx';
import { pick, useLang, useT } from '../../i18n.tsx';

interface Props {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  review: SubmissionItem | null;
}

export default function SentenceOrderQuestion({ question, value, onChange, review }: Props) {
  const t = useT();
  const { lang } = useLang();
  const chosen: string[] = Array.isArray(value) ? (value as string[]) : [];
  const locked = review !== null;
  const tokens = question.tokens ?? [];

  // Multiset difference: bank shows tokens not yet chosen
  const remaining = [...tokens];
  for (const c of chosen) {
    const idx = remaining.indexOf(c);
    if (idx >= 0) remaining.splice(idx, 1);
  }

  const addToken = (token: string) => onChange([...chosen, token]);
  const removeAt = (index: number) => onChange(chosen.filter((_, i) => i !== index));

  return (
    <div>
      {/* Assembled sentence */}
      <div
        className={`min-h-[52px] rounded-xl border px-3 py-2.5 flex flex-wrap items-center gap-1.5 transition-colors ${
          chosen.length > 0 ? 'border-line-strong bg-surface' : 'border-dashed border-line-strong bg-subtle/50'
        }`}
      >
        {chosen.length === 0 && <span className="px-1 text-sm text-muted">{t('q.orderPlaceholder')}</span>}
        {chosen.map((token, i) =>
          locked ? (
            <span key={`${token}-${i}`} className="rounded-lg bg-subtle px-2.5 py-1.5 font-display text-[1.05rem] text-ink">
              <RubyText text={token} />
            </span>
          ) : (
            <button
              key={`${token}-${i}`}
              type="button"
              onClick={() => removeAt(i)}
              title={t('q.remove')}
              className="rounded-lg bg-accent-soft px-2.5 py-1.5 font-display text-[1.05rem] text-ink hover:bg-rust-bg hover:text-rust transition-colors"
            >
              <RubyText text={token} />
            </button>
          )
        )}
      </div>

      {/* Token bank */}
      {!locked && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {remaining.map((token, i) => (
            <button
              key={`${token}-${i}`}
              type="button"
              onClick={() => addToken(token)}
              className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-display text-[1.05rem] text-ink shadow-card hover:border-accent hover:bg-accent-soft transition-colors"
            >
              <RubyText text={token} />
            </button>
          ))}
          {remaining.length === 0 && chosen.length > 0 && (
            <span className="text-[13px] text-muted">{t('q.orderAllPlaced')}</span>
          )}
        </div>
      )}

      {review && (
        <div className="mt-3">
          <StatusBadge status={review.status} />
          <ReviewDetail status={review.status} expectedAnswer={review.expectedAnswer} explanation={pick(lang, question.explanationEn, question.explanation)} />
        </div>
      )}
    </div>
  );
}
