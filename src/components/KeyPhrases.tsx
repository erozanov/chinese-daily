import { useState } from 'react';
import type { KeyPhrase } from '../../shared/types.ts';
import RubyText from '../ruby.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { pick, useLang, useT } from '../i18n.tsx';

interface Props {
  phrases: KeyPhrase[];
}

/** Teach-first block: key phrases with TTS, pinyin and localized gloss before the questions. */
export default function KeyPhrases({ phrases }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  if (phrases.length === 0) return null;

  const play = (zh: string, idx: number) => {
    const { voice } = pickVoice();
    setPlayingIdx(idx);
    speakText(zh, {
      lang: 'zh-TW',
      rate: 0.8,
      voice,
      onend: () => setPlayingIdx((cur) => (cur === idx ? null : cur)),
    });
  };

  return (
    <div className="mb-5 rounded-xl border border-accent-warm/40 bg-accent-soft/60 px-4 py-3.5">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-accent">
        {t('keyphrases.title')}
      </p>
      <div className="space-y-1.5">
        {phrases.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(p.zh, i)}
            title={t('keyphrases.listen')}
            className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
              playingIdx === i ? 'bg-surface' : 'hover:bg-surface/80'
            }`}
          >
            <svg
              width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round"
              className={`mt-1 shrink-0 ${playingIdx === i ? 'text-accent' : 'text-muted'}`}
            >
              <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
            </svg>
            <span>
              <span className="block font-display text-[1.05rem] leading-relaxed text-ink">
                <RubyText text={p.zh} />
              </span>
              <span className="block text-[13px] text-umber">{pick(lang, p.en, p.ru)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
