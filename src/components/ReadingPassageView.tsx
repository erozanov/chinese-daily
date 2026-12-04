import { useEffect, useRef, useState } from 'react';
import type { ReadingPassage, GlossaryTerm } from '../../shared/types.ts';
import RubyText from '../ruby.tsx';
import { pick, useLang, useT } from '../i18n.tsx';

type Segment = { type: 'text'; text: string } | { type: 'term'; term: GlossaryTerm };

/** Splits a paragraph into plain text and glossary-term segments (longest terms first). */
function segmentParagraph(paragraph: string, glossary: GlossaryTerm[]): Segment[] {
  const segments: Segment[] = [];
  let rest = paragraph;
  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);

  while (rest.length > 0) {
    let earliest = -1;
    let found: GlossaryTerm | null = null;
    for (const term of sorted) {
      const idx = rest.indexOf(term.term);
      if (idx >= 0 && (earliest === -1 || idx < earliest)) {
        earliest = idx;
        found = term;
      }
    }
    if (!found || earliest === -1) {
      segments.push({ type: 'text', text: rest });
      break;
    }
    if (earliest > 0) segments.push({ type: 'text', text: rest.slice(0, earliest) });
    segments.push({ type: 'term', term: found });
    rest = rest.slice(earliest + found.term.length);
  }
  return segments;
}

function GlossaryTermSpan({ term }: { term: GlossaryTerm }) {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="border-b border-dashed border-accent-warm text-inherit hover:bg-accent-soft rounded-sm px-0.5 -mx-0.5 transition-colors cursor-pointer"
      >
        <RubyText text={term.term} />
      </button>
      {open && (
        <span className="absolute left-0 top-full z-20 mt-1.5 w-max max-w-[240px] rounded-lg border border-line bg-surface px-3 py-2 shadow-lift">
          <span className="block font-display text-[15px] font-semibold text-ink">{term.term}</span>
          <span className="pinyin block text-umber">{term.pinyin}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-umber">{pick(lang, term.meaning, term.meaningRu)}</span>
        </span>
      )}
    </span>
  );
}

export default function ReadingPassageView({ passage }: { passage: ReadingPassage }) {
  const t = useT();
  return (
    <article className="rounded-xl border border-line bg-surface px-6 py-5">
      <h4 className="font-display text-[1.2rem] font-semibold text-ink">{passage.title}</h4>
      <div className="mt-3 space-y-4">
        {passage.paragraphs.map((p, i) => (
          <p key={i} className="prose-zh text-ink">
            {segmentParagraph(p, passage.glossary).map((seg, j) =>
              seg.type === 'text' ? (
                <RubyText key={j} text={seg.text} />
              ) : (
                <GlossaryTermSpan key={j} term={seg.term} />
              )
            )}
          </p>
        ))}
      </div>
      {passage.glossary.length > 0 && (
        <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-muted">
          {t('reading.note')}
        </p>
      )}
    </article>
  );
}
