import type { ItemStatus } from '../../../shared/types.ts';
import { useT } from '../../i18n.tsx';
import type { StringKey } from '../../strings.ts';

const STATUS_STYLE: Record<ItemStatus, string> = {
  correct: 'border-sage-border bg-sage-bg text-sage',
  incorrect: 'border-rust-border bg-rust-bg text-rust',
  tone_error: 'border-ochre-border bg-ochre-bg text-ochre',
  submitted_for_review: 'border-ochre-border bg-ochre-bg text-ochre',
};

const STATUS_KEY: Record<ItemStatus, StringKey> = {
  correct: 'status.correct',
  incorrect: 'status.incorrect',
  tone_error: 'status.toneError',
  submitted_for_review: 'status.review',
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  const t = useT();
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>
      {t(STATUS_KEY[status])}
    </span>
  );
}

function formatExpected(expected: unknown): string[] {
  if (expected === null || expected === undefined) return [];
  if (Array.isArray(expected)) return expected.map((e) => (typeof e === 'string' ? e : JSON.stringify(e)));
  if (typeof expected === 'string') return [expected];
  return [JSON.stringify(expected)];
}

export function ReviewDetail({
  status,
  expectedAnswer,
  explanation,
  optionTextById,
}: {
  status: ItemStatus;
  expectedAnswer: unknown;
  explanation?: string;
  optionTextById?: Map<string, string>;
}) {
  const t = useT();
  let expected = formatExpected(expectedAnswer);
  if (optionTextById) {
    expected = expected.map((id) => optionTextById.get(id) ?? id);
  }
  const showExpected = status !== 'correct' && status !== 'submitted_for_review' && expected.length > 0;

  return (
    <div className="mt-3 space-y-2.5">
      {status === 'tone_error' && expected.length > 0 && (
        <p className="text-sm text-ochre">
          {t('review.toneError')} <span className="font-semibold">{expected.join(' / ')}</span>
        </p>
      )}
      {showExpected && status !== 'tone_error' && (
        <p className="text-sm text-umber">
          <span className="font-semibold text-rust">{t('review.correctAnswer')} </span>
          <span className="font-medium text-ink">{expected.join('  ·  ')}</span>
        </p>
      )}
      {explanation && (
        <div className="rounded-lg bg-subtle px-4 py-3 text-sm leading-relaxed text-umber">{explanation}</div>
      )}
    </div>
  );
}
