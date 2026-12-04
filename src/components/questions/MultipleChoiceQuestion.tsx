import type { Question, SubmissionItem } from '../../../shared/types.ts';
import { StatusBadge, ReviewDetail } from './QuestionChrome.tsx';
import RubyText from '../../ruby.tsx';
import { pick, useLang } from '../../i18n.tsx';

interface Props {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  review: SubmissionItem | null;
}

export default function MultipleChoiceQuestion({ question, value, onChange, review }: Props) {
  const { lang } = useLang();
  const selected = typeof value === 'string' ? value : '';
  const locked = review !== null;
  const optionTextById = new Map((question.options ?? []).map((o) => [o.id, o.text]));

  return (
    <div>
      <div className="space-y-2.5">
        {(question.options ?? []).map((opt) => {
          const isSelected = selected === opt.id;
          const isCorrectOption = review && question.correctOptionId === opt.id;
          const isWrongPick = review && isSelected && review.status !== 'correct';

          let cls = 'border-line bg-surface hover:border-line-strong hover:bg-subtle/60';
          if (!locked && isSelected) cls = 'border-accent bg-accent-soft';
          if (locked) {
            if (isCorrectOption) cls = 'border-sage-border bg-sage-bg';
            else if (isWrongPick) cls = 'border-rust-border bg-rust-bg';
            else cls = 'border-line bg-surface opacity-70';
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => onChange(opt.id)}
              className={`w-full text-left rounded-xl border px-4 py-3 transition-colors flex items-center gap-3 ${cls} ${locked ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold uppercase
                  ${locked && isCorrectOption ? 'border-sage-border bg-surface text-sage' : ''}
                  ${locked && isWrongPick ? 'border-rust-border bg-surface text-rust' : ''}
                  ${!locked && isSelected ? 'border-accent bg-accent text-white' : ''}
                  ${(!locked || (!isCorrectOption && !isWrongPick)) && (locked || !isSelected) ? 'border-line-strong text-muted' : ''}
                `}
              >
                {opt.id}
              </span>
              <span className="text-[15px] text-ink">
                <RubyText text={opt.text} />
              </span>
            </button>
          );
        })}
      </div>

      {review && (
        <div className="mt-3">
          <StatusBadge status={review.status} />
          <ReviewDetail
            status={review.status}
            expectedAnswer={review.expectedAnswer}
            explanation={pick(lang, question.explanationEn, question.explanation)}
            optionTextById={optionTextById}
          />
        </div>
      )}
    </div>
  );
}
