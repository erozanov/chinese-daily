import { useState } from 'react';
import type { MediaObject } from '../../shared/types.ts';
import RubyText from '../ruby.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { useT } from '../i18n.tsx';

interface Props {
  sentences: string[];
  media: MediaObject;
}

interface Attempt {
  recognized: string;
  score: number;
}

/** Character-level similarity (0..100), punctuation/whitespace-insensitive. */
function scoreMatch(expected: string, got: string): number {
  const norm = (s: string) => s.replace(/[\s，。？！；、,.?!;「」『』]/g, '');
  const a = Array.from(norm(expected));
  const b = Array.from(norm(got));
  if (a.length === 0) return 0;
  // Levenshtein distance
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return Math.round((1 - dp[a.length][b.length] / Math.max(a.length, b.length)) * 100);
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
}

function getRecognizer(): (new () => RecognitionLike) | null {
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Repeat-after-me practice with browser speech recognition (zh-TW). */
export default function SpeakPractice({ sentences, media }: Props) {
  const t = useT();
  const supported = getRecognizer() !== null;
  const [active, setActive] = useState<number | null>(null);
  const [attempts, setAttempts] = useState<Record<number, Attempt>>({});
  const [error, setError] = useState<string | null>(null);

  const play = (zh: string) => {
    const { voice } = pickVoice();
    speakText(zh, { lang: media.lang, rate: media.rateSlow, voice });
  };

  const listen = (sentence: string, idx: number) => {
    const Ctor = getRecognizer();
    if (!Ctor) return;
    setError(null);
    setActive(idx);
    const rec = new Ctor();
    rec.lang = 'zh-TW';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const recognized = e.results[0]?.[0]?.transcript ?? '';
      setAttempts((prev) => ({
        ...prev,
        [idx]: { recognized, score: scoreMatch(sentence, recognized) },
      }));
    };
    rec.onerror = (e) => {
      setError(e.error === 'not-allowed' ? t('speak.noMic') : `${t('speak.error')} (${e.error}).`);
    };
    rec.onend = () => setActive((cur) => (cur === idx ? null : cur));
    rec.start();
  };

  if (sentences.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl border border-line bg-subtle/60 px-4 py-3.5">
      <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-accent">
        {t('speak.title')}
      </p>
      <p className="mb-3 text-[12.5px] text-muted">
        {t('speak.desc')}
      </p>

      {!supported && (
        <p className="rounded-lg border border-ochre-border bg-ochre-bg px-3 py-2 text-[12.5px] text-ochre">
          {t('speak.unsupported')}
        </p>
      )}

      <div className="space-y-2">
        {sentences.map((sentence, idx) => {
          const attempt = attempts[idx];
          return (
            <div key={idx} className="rounded-lg border border-line bg-surface px-3 py-2.5">
              <div className="flex items-start gap-2">
                <span className="flex-1">
                  <span className="block font-display text-[1.02rem] leading-relaxed text-ink">
                    <RubyText text={sentence} />
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => play(sentence)}
                  title={t('speak.listen')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong text-accent hover:bg-accent-soft transition-colors"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  </svg>
                </button>
                {supported && (
                  <button
                    type="button"
                    onClick={() => listen(sentence, idx)}
                    disabled={active !== null}
                    title={t('speak.speak')}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      active === idx
                        ? 'bg-rust text-white animate-pulse'
                        : 'bg-accent text-white hover:bg-accent-hover disabled:opacity-40'
                    }`}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="2" width="6" height="12" rx="3" />
                      <path d="M5 10a7 7 0 0 0 14 0M12 19v3" />
                    </svg>
                  </button>
                )}
              </div>

              {active === idx && <p className="mt-1.5 text-[12.5px] font-medium text-rust">{t('speak.listening')}</p>}

              {attempt && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      attempt.score >= 80
                        ? 'border-sage-border bg-sage-bg text-sage'
                        : 'border-ochre-border bg-ochre-bg text-ochre'
                    }`}
                  >
                    {attempt.score >= 80 ? t('speak.great') : t('speak.almost')} · {attempt.score}%
                  </span>
                  <span className="text-[12.5px] text-muted">
                    {t('speak.recognized')} <span className="font-display text-ink">{attempt.recognized || '—'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => listen(sentence, idx)}
                    disabled={active !== null}
                    className="text-[12px] font-medium text-accent hover:text-accent-hover disabled:opacity-40"
                  >
                    {t('speak.retry')}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && <p className="mt-2 text-[12.5px] text-rust">{error}</p>}
    </div>
  );
}
