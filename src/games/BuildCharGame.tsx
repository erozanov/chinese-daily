import { useMemo, useState } from 'react';
import { GameHeader, ProgressDots, ResultScreen, shuffle } from './GameChrome.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { toPinyin } from '../ruby.tsx';
import { pick, useLang, useT } from '../i18n.tsx';
import data from './data/components.json';

interface CharEntry {
  char: string;
  pinyin: string;
  ru: string;
  en: string;
  parts: string[];
  partMeaningsRu: string[];
  partMeaningsEn: string[];
  storyRu: string;
  storyEn: string;
}

const CHARS = data.characters as CharEntry[];
const ALL_PARTS = [...new Set(CHARS.flatMap((c) => c.parts))];
const ROUNDS = 8;

interface Round {
  entry: CharEntry;
  mode: 'assemble' | 'decompose';
  bank: string[];
}

function buildRounds(seed: number): Round[] {
  void seed;
  return shuffle(CHARS)
    .slice(0, ROUNDS)
    .map((entry, i) => {
      const decoys = shuffle(ALL_PARTS.filter((p) => !entry.parts.includes(p))).slice(0, Math.max(2, 6 - entry.parts.length));
      return {
        entry,
        mode: i % 2 === 0 ? 'assemble' : 'decompose',
        bank: shuffle([...entry.parts, ...decoys]),
      };
    });
}

interface Props {
  onExit: () => void;
}

/** «Конструктор» — assemble a character from components / pick components of a shown character. */
export default function BuildCharGame({ onExit }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [session, setSession] = useState(0);
  const rounds = useMemo(() => buildRounds(session), [session]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[idx];
  const { entry, mode, bank } = round;
  const gloss = pick(lang, entry.en, entry.ru);
  const partMeanings = lang === 'ru' ? entry.partMeaningsRu : entry.partMeaningsEn;
  const story = pick(lang, entry.storyEn, entry.storyRu);

  const toggle = (part: string) => {
    if (checked) return;
    setSelected((prev) => (prev.includes(part) ? prev.filter((p) => p !== part) : [...prev, part]));
  };

  const isRight =
    selected.length === entry.parts.length && entry.parts.every((p) => selected.includes(p));

  const check = () => {
    if (checked) return;
    setChecked(true);
    if (isRight) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (idx + 1 >= rounds.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setSelected([]);
      setChecked(false);
    }
  };

  const restart = () => {
    setSession((s) => s + 1);
    setIdx(0);
    setCorrect(0);
    setSelected([]);
    setChecked(false);
    setDone(false);
  };

  if (done) {
    return (
      <div>
        <GameHeader title={t('build.title')} onExit={onExit} />
        <ResultScreen game="build" correct={correct} total={rounds.length} onRestart={restart} onExit={onExit} />
      </div>
    );
  }

  return (
    <div>
      <GameHeader title={t('build.title')} onExit={onExit} />
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-card">
        <ProgressDots total={rounds.length} current={idx} correct={correct} />

        {mode === 'assemble' ? (
          <div className="mt-5">
            <p className="text-[14px] text-muted">{t('build.assemble')}</p>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const { voice } = pickVoice();
                  speakText(entry.char, { lang: 'zh-TW', rate: 0.85, voice });
                }}
                title={t('games.listen')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-accent hover:bg-accent-soft transition-colors"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              </button>
              <div>
                <span className="pinyin text-[1.05rem] text-umber">{entry.pinyin}</span>
                <span className="ml-2 text-[1.05rem] font-medium text-ink">— {gloss}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p className="text-[14px] text-muted">{t('build.decompose')}</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="font-display text-[3rem] leading-none text-ink">{entry.char}</span>
              <div>
                <span className="pinyin text-[1.05rem] text-umber">{entry.pinyin}</span>
                <span className="ml-2 text-[1.05rem] font-medium text-ink">— {gloss}</span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          {bank.map((part) => {
            const isSel = selected.includes(part);
            const isPart = entry.parts.includes(part);
            let cls = 'border-line bg-surface hover:border-accent hover:bg-accent-soft';
            if (checked) {
              if (isPart) cls = 'border-sage-border bg-sage-bg';
              else if (isSel) cls = 'border-rust-border bg-rust-bg';
              else cls = 'border-line bg-subtle/30 opacity-60';
            } else if (isSel) {
              cls = 'border-accent bg-accent-soft';
            }
            return (
              <button
                key={part}
                type="button"
                onClick={() => toggle(part)}
                className={`flex h-14 min-w-14 items-center justify-center rounded-xl border px-3 font-display text-[1.7rem] text-ink transition-colors ${cls}`}
              >
                {part}
              </button>
            );
          })}
        </div>

        {!checked ? (
          <button
            type="button"
            onClick={check}
            disabled={selected.length !== entry.parts.length}
            className="mt-5 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {t('build.check')} ({selected.length}/{entry.parts.length})
          </button>
        ) : (
          <div className="mt-5">
            <p className={`text-[14.5px] font-medium ${isRight ? 'text-sage' : 'text-rust'}`}>
              {isRight ? `${t('build.correct')} ` : `${t('build.wrong')} ${entry.parts.join(' + ')}. `}
              <span className="font-normal text-umber">
                {entry.parts.map((p, i) => `${p} ${toPinyin(p)} — ${partMeanings[i]}`).join('; ')}. {story}
              </span>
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
