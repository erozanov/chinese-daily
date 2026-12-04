import { useEffect, useRef, useState } from 'react';
import { postGameResult } from '../api.ts';
import { useLang, useT } from '../i18n.tsx';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function ProgressDots({ total, current, correct }: { total: number; current: number; correct: number }) {
  const t = useT();
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-full ${
            i < current ? 'bg-accent' : i === current ? 'bg-accent-warm ring-2 ring-accent-soft' : 'bg-line'
          }`}
        />
      ))}
      <span className="ml-2 text-[12.5px] text-muted">
        {t('games.correct')}: {correct}
      </span>
    </div>
  );
}

interface ResultScreenProps {
  game: string;
  correct: number;
  total: number;
  onRestart: () => void;
  onExit: () => void;
}

export function ResultScreen({ game, correct, total, onRestart, onExit }: ResultScreenProps) {
  const t = useT();
  const { lang } = useLang();
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const [trackerNote, setTrackerNote] = useState<string | null>(null);
  const posted = useRef(false);

  useEffect(() => {
    if (posted.current) return;
    posted.current = true;
    postGameResult(game, correct, total, lang)
      .then((res) => {
        if (res.applied) setTrackerNote(`${t('games.trackerApplied')} ${res.vocabularyScore}`);
        else setTrackerNote(t('games.trackerHint'));
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, correct, total]);

  return (
    <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent-soft">
        <span className="font-display text-2xl font-semibold text-accent">{pct}%</span>
      </div>
      <h3 className="font-display text-[1.4rem] font-semibold text-ink">
        {pct >= 90 ? t('games.resultExcellent') : pct >= 70 ? t('games.resultGood') : t('games.resultOk')}
      </h3>
      <p className="mt-1 text-umber">
        {t('games.correct')}: {correct} {t('games.of')} {total}
      </p>
      {trackerNote && <p className="mt-3 text-[13px] text-accent">{trackerNote}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={onExit}
          className="rounded-lg border border-line-strong bg-surface px-5 py-2.5 text-sm font-medium text-umber hover:bg-subtle transition-colors"
        >
          {t('games.toGames')}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
        >
          {t('games.restart')}
        </button>
      </div>
    </div>
  );
}

export function GameHeader({ title, onExit }: { title: string; onExit: () => void }) {
  const t = useT();
  return (
    <div className="mb-5 flex items-center justify-between">
      <h2 className="font-display text-[1.3rem] font-semibold text-ink">{title}</h2>
      <button
        type="button"
        onClick={onExit}
        className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
      >
        {t('games.back')}
      </button>
    </div>
  );
}
