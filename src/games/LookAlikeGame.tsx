import { useMemo, useState } from 'react';
import { GameHeader, ProgressDots, ResultScreen, shuffle } from './GameChrome.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { toPinyin } from '../ruby.tsx';
import { pick, useLang, useT } from '../i18n.tsx';
import confusables from './data/confusables.json';

interface Confusable {
  word: string;
  pinyin: string;
  ru: string;
  en: string;
  options: string[];
  hintRu: string;
  hintEn: string;
}

const DATA = confusables as Confusable[];
const ROUNDS = 10;

interface Props {
  onExit: () => void;
}

/** «Одно лицо?» — pick the character that matches the pinyin + meaning among lookalikes. */
export default function LookAlikeGame({ onExit }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [session, setSession] = useState(0);
  const rounds = useMemo(() => shuffle(DATA).slice(0, ROUNDS).map((r) => ({ ...r, shuffled: shuffle(r.options) })), [session]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const round = rounds[idx];
  const gloss = pick(lang, round.en, round.ru);

  const pickAnswer = (ch: string) => {
    if (picked) return;
    setPicked(ch);
    if (ch === round.word) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (idx + 1 >= rounds.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const restart = () => {
    setSession((s) => s + 1);
    setIdx(0);
    setCorrect(0);
    setPicked(null);
    setDone(false);
  };

  if (done) {
    return (
      <div>
        <GameHeader title={`${t('lookalike.title')}`} onExit={onExit} />
        <ResultScreen game="lookalike" correct={correct} total={rounds.length} onRestart={restart} onExit={onExit} />
      </div>
    );
  }

  return (
    <div>
      <GameHeader title={`${t('lookalike.title')}`} onExit={onExit} />
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-card">
        <ProgressDots total={rounds.length} current={idx} correct={correct} />

        <p className="mt-5 text-[14px] text-muted">{t('lookalike.instruction')}</p>
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const { voice } = pickVoice();
              speakText(round.word, { lang: 'zh-TW', rate: 0.85, voice });
            }}
            title={t('games.listen')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-accent hover:bg-accent-soft transition-colors"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
            </svg>
          </button>
          <div>
            <span className="pinyin text-[1.05rem] text-umber">{round.pinyin}</span>
            <span className="ml-2 text-[1.05rem] font-medium text-ink">— {gloss}</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3">
          {round.shuffled.map((ch) => {
            const isAnswer = ch === round.word;
            const isPicked = ch === picked;
            let cls = 'border-line bg-subtle/50 hover:border-accent hover:bg-accent-soft';
            if (picked) {
              if (isAnswer) cls = 'border-sage-border bg-sage-bg';
              else if (isPicked) cls = 'border-rust-border bg-rust-bg';
              else cls = 'border-line bg-subtle/30 opacity-60';
            }
            return (
              <div
                key={ch}
                role="button"
                tabIndex={0}
                onClick={() => pickAnswer(ch)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') pickAnswer(ch);
                }}
                className={`relative flex h-20 cursor-pointer flex-col items-center justify-center rounded-xl border font-display text-[2.2rem] text-ink transition-colors ${cls}`}
              >
                {picked && (
                  <button
                    type="button"
                    title={t('games.listen')}
                    onClick={(e) => {
                      e.stopPropagation();
                      const { voice } = pickVoice();
                      speakText(ch, { lang: 'zh-TW', rate: 0.85, voice });
                    }}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-accent hover:bg-accent-soft transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                    </svg>
                  </button>
                )}
                {ch}
                {picked && <span className="pinyin text-[0.85rem] font-normal text-umber">{toPinyin(ch)}</span>}
              </div>
            );
          })}
        </div>

        {picked && (
          <div className="mt-5">
            <p className={`text-[14.5px] font-medium ${picked === round.word ? 'text-sage' : 'text-rust'}`}>
              {picked === round.word
                ? `${t('lookalike.correct')} ${round.word} ${round.pinyin} — ${gloss}. `
                : `${t('lookalike.wrong')} ${round.word} ${round.pinyin} (${gloss}). `}
              <span className="font-normal text-umber">{pick(lang, round.hintEn, round.hintRu)}</span>
            </p>
            <button
              type="button"
              onClick={next}
              className="mt-4 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
            >
              {idx + 1 >= rounds.length ? t('games.result') : t('games.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
