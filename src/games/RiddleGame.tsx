import { useMemo, useState } from 'react';
import { GameHeader, ProgressDots, ResultScreen, shuffle } from './GameChrome.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { toPinyin } from '../ruby.tsx';
import { HintButton } from '../components/questions/QuestionHint.tsx';
import { useLang, useT } from '../i18n.tsx';
import riddlesData from './data/riddles.json';

interface Riddle {
  answer: string;
  hints: string[];
  hintsRu: string[];
  hintsEn: string[];
  choices: string[];
}

const DATA = riddlesData as Riddle[];
const ROUNDS = 8;

interface Props {
  onExit: () => void;
}

/** «Угадай слово» — listen to simple Chinese hints and guess the word (friend's game idea). */
export default function RiddleGame({ onExit }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [session, setSession] = useState(0);
  const rounds = useMemo(
    () => shuffle(DATA).slice(0, ROUNDS).map((r) => ({ ...r, shuffled: shuffle(r.choices) })),
    [session]
  );
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [hintsShown, setHintsShown] = useState(1);
  const [showPinyin, setShowPinyin] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const round = rounds[idx];
  const hintGlosses = lang === 'ru' ? round.hintsRu : round.hintsEn;

  const speak = (text: string) => {
    const { voice } = pickVoice();
    speakText(text, { lang: 'zh-TW', rate: 0.85, voice });
  };

  const pick = (ch: string) => {
    if (picked) return;
    setPicked(ch);
    if (ch === round.answer) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (idx + 1 >= rounds.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setHintsShown(1);
      setShowPinyin(false);
      setPicked(null);
    }
  };

  const restart = () => {
    setSession((s) => s + 1);
    setIdx(0);
    setCorrect(0);
    setHintsShown(1);
    setShowPinyin(false);
    setPicked(null);
    setDone(false);
  };

  if (done) {
    return (
      <div>
        <GameHeader title={t('riddles.title')} onExit={onExit} />
        <ResultScreen game="riddles" correct={correct} total={rounds.length} onRestart={restart} onExit={onExit} />
      </div>
    );
  }

  return (
    <div>
      <GameHeader title={t('riddles.title')} onExit={onExit} />
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-card">
        <ProgressDots total={rounds.length} current={idx} correct={correct} />

        <p className="mt-4 text-[14px] text-muted">{t('riddles.instruction')}</p>

        <div className="mt-4 space-y-2">
          {round.hints.slice(0, hintsShown).map((hint, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-lg bg-subtle/60 px-3.5 py-2.5">
              <button
                type="button"
                onClick={() => speak(hint)}
                title={t('games.listen')}
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent hover:bg-accent-soft transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              </button>
              <div>
                <p className="font-display text-[1.08rem] leading-relaxed text-ink">{hint}</p>
                <p className="pinyin text-umber">{toPinyin(hint)}</p>
                <p className="mt-0.5 text-[12.5px] text-muted">{hintGlosses[i]}</p>
              </div>
            </div>
          ))}
        </div>

        {!picked && hintsShown < round.hints.length && (
          <button
            type="button"
            onClick={() => setHintsShown((n) => n + 1)}
            className="mt-3 text-[13px] font-medium text-accent hover:text-accent-hover"
          >
            {t('riddles.more')} ({hintsShown}/{round.hints.length})
          </button>
        )}

        <div className="mt-5 flex items-center justify-between">
          <p className="text-[13px] text-muted">{t('riddles.choose')}</p>
          <HintButton open={showPinyin} onToggle={() => setShowPinyin((v) => !v)} />
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {round.shuffled.map((ch) => {
            const isAnswer = ch === round.answer;
            const isPicked = ch === picked;
            let cls = 'border-line bg-surface hover:border-accent hover:bg-accent-soft';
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
                onClick={() => pick(ch)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') pick(ch);
                }}
                className={`relative cursor-pointer rounded-xl border px-3 py-3 text-center text-ink transition-colors ${cls}`}
              >
                <button
                  type="button"
                  title={t('games.listenOption')}
                  onClick={(e) => {
                    e.stopPropagation();
                    speak(ch);
                  }}
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-accent hover:bg-accent-soft transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  </svg>
                </button>
                <span className="block font-display text-[1.25rem]">{ch}</span>
                {(showPinyin || picked) && <span className="pinyin mt-0.5 block text-umber">{toPinyin(ch)}</span>}
              </div>
            );
          })}
        </div>

        {picked && (
          <div className="mt-5">
            <p className={`text-[14.5px] font-medium ${picked === round.answer ? 'text-sage' : 'text-rust'}`}>
              {picked === round.answer ? `${t('riddles.correct')} ` : `${t('riddles.answer')} ${round.answer}. `}
              <button
                type="button"
                onClick={() => speak(round.answer)}
                className="font-normal text-accent hover:text-accent-hover"
              >
                {t('riddles.listenAgain')}
              </button>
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
