import { useEffect, useMemo, useState } from 'react';
import type { VocabWord } from '../../shared/types.ts';
import { fetchVocabulary } from '../api.ts';
import { GameHeader, ProgressDots, ResultScreen, shuffle } from './GameChrome.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { pick, useLang, useT } from '../i18n.tsx';

const PAIRS = 8;

interface Card {
  key: string;
  pairId: number;
  kind: 'zh' | 'ru';
  text: string;
  zh?: string;
  pinyin?: string;
}

interface Props {
  onExit: () => void;
}

function deal(words: VocabWord[], lang: 'en' | 'ru'): Card[] {
  const picked = shuffle(words.filter((w) => (pick(lang, w.en, w.ru) || '').length > 1)).slice(0, PAIRS);
  const cards: Card[] = picked.flatMap((w, i) => [
    { key: `${i}-zh`, pairId: i, kind: 'zh' as const, text: w.zh, zh: w.zh, pinyin: w.pinyin },
    { key: `${i}-ru`, pairId: i, kind: 'ru' as const, text: pick(lang, w.en, w.ru) },
  ]);
  return shuffle(cards);
}

/** «Пары» — memory game: match character with its translation. */
export default function MemoryGame({ onExit }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [words, setWords] = useState<VocabWord[] | null>(null);
  const [session, setSession] = useState(0);
  const cards = useMemo(() => (words && words.length >= PAIRS ? deal(words, lang) : []), [words, session, lang]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [lock, setLock] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetchVocabulary()
      .then(setWords)
      .catch(() => setWords([]));
  }, []);

  const flip = (card: Card) => {
    if (lock || open.includes(card.key) || matched.includes(card.pairId) || done) return;
    if (card.kind === 'zh' && card.zh) {
      const { voice } = pickVoice();
      speakText(card.zh, { lang: 'zh-TW', rate: 0.9, voice });
    }
    const nextOpen = [...open, card.key];
    setOpen(nextOpen);
    if (nextOpen.length === 2) {
      const [a, b] = nextOpen.map((k) => cards.find((c) => c.key === k)!);
      if (a.pairId === b.pairId) {
        setMatched((m) => [...m, a.pairId]);
        setOpen([]);
        if (matched.length + 1 >= PAIRS) {
          setTimeout(() => setDone(true), 500);
        }
      } else {
        setLock(true);
        setMisses((n) => n + 1);
        setTimeout(() => {
          setOpen([]);
          setLock(false);
        }, 750);
      }
    }
  };

  const restart = () => {
    setSession((s) => s + 1);
    setOpen([]);
    setMatched([]);
    setMisses(0);
    setLock(false);
    setDone(false);
  };

  const correctPairs = Math.max(0, PAIRS - misses);

  if (words === null) {
    return <div className="py-16 text-center text-muted">{t('games.loadingCards')}</div>;
  }

  if (done) {
    return (
      <div>
        <GameHeader title={t('memory.title')} onExit={onExit} />
        <ResultScreen game="memory" correct={correctPairs} total={PAIRS} onRestart={restart} onExit={onExit} />
      </div>
    );
  }

  return (
    <div>
      <GameHeader title={t('memory.title')} onExit={onExit} />
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-card">
        <div className="flex items-center justify-between">
          <ProgressDots total={PAIRS} current={matched.length} correct={matched.length} />
          <span className="text-[12.5px] text-muted">{t('memory.misses')}: {misses}</span>
        </div>
        <p className="mt-3 text-[13.5px] text-muted">{t('memory.instruction')}</p>

        <div className="mt-5 grid grid-cols-4 gap-2.5">
          {cards.map((card) => {
            const isOpen = open.includes(card.key) || matched.includes(card.pairId);
            const isMatched = matched.includes(card.pairId);
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => flip(card)}
                className={`flex min-h-16 items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-colors ${
                  isMatched
                    ? 'border-sage-border bg-sage-bg'
                    : isOpen
                      ? 'border-accent bg-accent-soft'
                      : 'border-line bg-subtle/50 hover:border-line-strong hover:bg-subtle'
                }`}
              >
                {isOpen ? (
                  card.kind === 'zh' ? (
                    <span>
                      <span className="block font-display text-[1.4rem] text-ink">{card.text}</span>
                      {card.pinyin && <span className="pinyin block text-umber">{card.pinyin}</span>}
                    </span>
                  ) : (
                    <span className="text-[13px] leading-snug text-ink">{card.text}</span>
                  )
                ) : (
                  <span className="font-display text-[1.2rem] text-line-strong">？</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
