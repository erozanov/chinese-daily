import type { Question } from '../../../shared/types.ts';
import { toPinyin } from '../../ruby.tsx';
import { pick, useLang, useT } from '../../i18n.tsx';

export { toPinyin };

function HintRow({ zh, ru, en }: { zh: string; ru?: string; en?: string }) {
  const { lang } = useLang();
  const gloss = pick(lang, en, ru);
  return (
    <div className="border-t border-line/70 py-2 first:border-t-0 first:pt-0 last:pb-0">
      <p className="font-display text-[15px] leading-relaxed text-ink">{zh}</p>
      <p className="pinyin text-umber">{toPinyin(zh)}</p>
      {gloss && <p className="mt-0.5 text-[13px] leading-snug text-muted">{gloss}</p>}
    </div>
  );
}

/** Pinyin + localized hint content for a question, shown on demand. */
export function HintBody({ question }: { question: Question }) {
  const { lang } = useLang();
  const t = useT();
  return (
    <div className="rounded-xl border border-line bg-subtle/70 px-4 py-3">
      <HintRow zh={question.prompt} ru={question.promptRu} en={question.promptEn} />
      {question.options && question.options.length > 0 && (
        <div className="mt-1">
          {question.options.map((o) => (
            <HintRow key={o.id} zh={`${o.id.toUpperCase()}. ${o.text}`} ru={o.ru} en={o.en} />
          ))}
        </div>
      )}
      {question.sentenceTemplate && (
        <HintRow zh={question.sentenceTemplate.replace('___', '＿＿＿')} ru={question.sentenceRu} en={question.sentenceEn} />
      )}
      {question.hint && (
        <div className="mt-1 border-t border-line/70 pt-2 text-[13px] text-umber">
          <span className="font-semibold text-accent">{t('q.hintPrefix')}</span>
          {question.hint}
          {pick(lang, question.hintEn, question.hintRu) && (
            <span className="text-muted"> — {pick(lang, question.hintEn, question.hintRu)}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function HintButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
        open
          ? 'border-accent-warm bg-accent-soft text-accent'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:text-umber'
      }`}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z" />
      </svg>
      {t('q.hint')}
    </button>
  );
}
