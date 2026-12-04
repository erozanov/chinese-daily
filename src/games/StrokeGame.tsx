import { useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { VocabWord } from '../../shared/types.ts';
import { fetchVocabulary } from '../api.ts';
import { GameHeader, ProgressDots, ResultScreen, shuffle } from './GameChrome.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { toPinyin } from '../ruby.tsx';
import { pick, useLang, useT } from '../i18n.tsx';

const SESSION_CHARS = 5;

interface CharItem {
  char: string;
  word: string;
  pinyin: string;
  ru: string;
  en: string;
}

function collectChars(words: VocabWord[]): CharItem[] {
  const seen = new Map<string, CharItem>();
  for (const w of words) {
    for (const ch of w.zh) {
      if (/[\u4e00-\u9fff]/.test(ch) && !seen.has(ch)) {
        seen.set(ch, { char: ch, word: w.zh, pinyin: w.pinyin, ru: w.ru ?? '', en: w.en ?? '' });
      }
    }
  }
  return [...seen.values()];
}

function makeLoader() {
  return (char: string, onLoad: (data: unknown) => void, onError: (err: unknown) => void) => {
    fetch(`${import.meta.env.BASE_URL}hanzi-data/${encodeURIComponent(char)}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no data'))))
      .then(onLoad)
      .catch(onError);
  };
}

interface Props {
  onExit: () => void;
}

/** «Прописи» — stroke-order animation + draw-it-yourself quiz (hanzi-writer). */
export default function StrokeGame({ onExit }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [allChars, setAllChars] = useState<CharItem[] | null>(null);
  const [session, setSession] = useState(0);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mode, setMode] = useState<'watch' | 'write' | 'feedback'>('watch');
  const [mistakes, setMistakes] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const holderRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  useEffect(() => {
    fetchVocabulary()
      .then((words) => setAllChars(collectChars(words)))
      .catch(() => setAllChars([]));
  }, []);

  const rounds = useMemo(
    () => (allChars && allChars.length > 0 ? shuffle(allChars).slice(0, SESSION_CHARS) : []),
    [allChars, session]
  );
  const current = rounds[idx];
  const gloss = current ? pick(lang, current.en, current.ru) : '';

  // Recreate the writer whenever the character or mode changes
  useEffect(() => {
    if (!current || !holderRef.current || done) return;
    setLoadError(false);
    holderRef.current.innerHTML = '';
    const writer = HanziWriter.create(holderRef.current, current.char, {
      width: 240,
      height: 240,
      padding: 14,
      strokeColor: '#8B5A3C',
      radicalColor: '#C49A6C',
      outlineColor: '#E8DFD3',
      showOutline: true,
      strokeAnimationSpeed: 1.1,
      delayBetweenStrokes: 350,
      charDataLoader: makeLoader(),
      onLoadCharDataError: () => setLoadError(true),
    } as never);
    writerRef.current = writer;
    if (mode === 'watch') {
      writer.loopCharacterAnimation();
    } else if (mode === 'write') {
      writer.quiz({
        onComplete: (summary: { totalMistakes: number }) => {
          setMistakes(summary.totalMistakes);
          if (summary.totalMistakes <= 1) setCorrect((c) => c + 1);
          setMode('feedback');
        },
      } as never);
    }
    return () => {
      writer.cancelQuiz();
      writerRef.current = null;
    };
  }, [current, mode, done]);

  const next = () => {
    if (idx + 1 >= rounds.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setMode('watch');
      setMistakes(null);
    }
  };

  const restart = () => {
    setSession((s) => s + 1);
    setIdx(0);
    setCorrect(0);
    setMode('watch');
    setMistakes(null);
    setDone(false);
  };

  if (allChars === null) {
    return <div className="py-16 text-center text-muted">{t('games.loadingChars')}</div>;
  }

  if (done) {
    return (
      <div>
        <GameHeader title={t('strokes.title')} onExit={onExit} />
        <ResultScreen game="strokes" correct={correct} total={rounds.length} onRestart={restart} onExit={onExit} />
      </div>
    );
  }

  if (!current) return null;

  return (
    <div>
      <GameHeader title={t('strokes.title')} onExit={onExit} />
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-card">
        <ProgressDots total={rounds.length} current={idx} correct={correct} />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const { voice } = pickVoice();
              speakText(current.char, { lang: 'zh-TW', rate: 0.85, voice });
            }}
            title={t('games.listen')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-accent hover:bg-accent-soft transition-colors"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
            </svg>
          </button>
          <div>
            <span className="pinyin text-[1.05rem] text-umber">{current.pinyin}</span>
            <span className="ml-2 text-[1.05rem] font-medium text-ink">
              {current.word} — {gloss}
            </span>
            {current.word.length > 1 && (
              <span className="ml-2 pinyin text-umber">({t('strokes.char')} {current.char}: {toPinyin(current.char)})</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center">
          {loadError ? (
            <p className="py-16 text-[14px] text-ochre">{t('strokes.noData')}</p>
          ) : (
            <div ref={holderRef} className="rounded-xl border border-line bg-canvas" />
          )}

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {mode === 'watch' && !loadError && (
              <button
                type="button"
                onClick={() => setMode('write')}
                className="rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
              >
                {t('strokes.write')}
              </button>
            )}
            {mode === 'write' && (
              <p className="text-[14px] text-umber">{t('strokes.draw')}</p>
            )}
            {mode === 'feedback' && (
              <div className="text-center">
                <p className={`text-[15px] font-medium ${mistakes !== null && mistakes <= 1 ? 'text-sage' : 'text-ochre'}`}>
                  {mistakes === 0
                    ? t('strokes.perfect')
                    : mistakes !== null && mistakes <= 1
                      ? `${t('strokes.great')} ${mistakes} ${t('strokes.mistake1')}`
                      : `${t('strokes.done')} ${mistakes} ${t('strokes.mistakes')}`}
                </p>
                <div className="mt-3 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('watch');
                      setMistakes(null);
                    }}
                    className="rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm text-umber hover:bg-subtle transition-colors"
                  >
                    {t('strokes.retry')}
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
                  >
                    {idx + 1 >= rounds.length ? t('games.result') : t('strokes.next')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
