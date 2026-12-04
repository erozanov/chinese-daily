import { useRef, useState } from 'react';
import type { Question, SubmissionItem } from '../../../shared/types.ts';
import { StatusBadge, ReviewDetail } from './QuestionChrome.tsx';
import PinyinHelperBar from '../PinyinHelperBar.tsx';
import RubyText from '../../ruby.tsx';
import { pick, useLang, useT } from '../../i18n.tsx';

interface Props {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  review: SubmissionItem | null;
}

export default function FillBlankQuestion({ question, value, onChange, review }: Props) {
  const t = useT();
  const { lang } = useLang();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const answer = typeof value === 'string' ? value : '';
  const locked = review !== null;
  const mode = question.answerMode ?? 'characters';
  const isPinyin = mode === 'pinyin';

  const template = question.sentenceTemplate ?? '___';
  const blankAt = template.indexOf('___');
  const before = blankAt >= 0 ? template.slice(0, blankAt) : template;
  const after = blankAt >= 0 ? template.slice(blankAt + 3) : '';

  const insertAtCursor = (ch: string) => {
    const el = inputRef.current;
    if (!el) {
      onChange(answer + ch);
      return;
    }
    const start = el.selectionStart ?? answer.length;
    const end = el.selectionEnd ?? start;
    const next = answer.slice(0, start) + ch + answer.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const inputWidth = Math.max(6, Math.min(24, answer.length + 4));

  const borderCls = review
    ? review.status === 'correct'
      ? 'border-sage-border bg-sage-bg'
      : review.status === 'tone_error'
        ? 'border-ochre-border bg-ochre-bg'
        : 'border-rust-border bg-rust-bg'
    : 'border-line-strong bg-surface focus:border-accent';

  return (
    <div>
      <p className="font-display text-[1.05rem] leading-loose text-ink">
        <RubyText text={before} />
        <input
          ref={inputRef}
          type="text"
          value={answer}
          disabled={locked}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={isPinyin ? 'pīnyīn' : '填詞'}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          lang={isPinyin ? 'en' : 'zh-Hant'}
          style={{ width: `${inputWidth}ch` }}
          className={`mx-1 inline-block rounded-lg border-b-2 px-2 py-0.5 text-center text-[1rem] text-ink placeholder:text-muted/60 transition-colors ${borderCls} ${
            locked ? 'cursor-default' : ''
          }`}
        />
        <RubyText text={after} />
      </p>

      {isPinyin && !locked && (
        <div className={`mt-2.5 transition-opacity ${focused ? 'opacity-100' : 'opacity-60'}`}>
          <PinyinHelperBar onInsert={insertAtCursor} />
        </div>
      )}
      {!isPinyin && !locked && (
        <p className="mt-2 text-[12.5px] text-muted">{t('q.ime')}</p>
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
