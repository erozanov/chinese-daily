import { useState } from 'react';
import { useT } from '../i18n.tsx';
import type { StringKey } from '../strings.ts';
import LookAlikeGame from './LookAlikeGame.tsx';
import BuildCharGame from './BuildCharGame.tsx';
import StrokeGame from './StrokeGame.tsx';
import MemoryGame from './MemoryGame.tsx';
import RiddleGame from './RiddleGame.tsx';

type GameId = 'lookalike' | 'build' | 'strokes' | 'memory' | 'riddles';

const GAMES: { id: GameId; title: string; zh: string; descKey: StringKey; timeKey: StringKey }[] = [
  { id: 'lookalike', title: 'Одно лицо?', zh: '找不同', descKey: 'game.lookalike.desc', timeKey: 'game.min2' },
  { id: 'build', title: 'Конструктор', zh: '拼字', descKey: 'game.build.desc', timeKey: 'game.min3' },
  { id: 'strokes', title: 'Прописи', zh: '寫字', descKey: 'game.strokes.desc', timeKey: 'game.min3' },
  { id: 'memory', title: 'Пары', zh: '記憶遊戲', descKey: 'game.memory.desc', timeKey: 'game.min2' },
  { id: 'riddles', title: 'Угадай слово', zh: '猜詞', descKey: 'game.riddles.desc', timeKey: 'game.min3' },
];

export default function GamesPage() {
  const t = useT();
  const [active, setActive] = useState<GameId | null>(null);

  if (active === 'lookalike') return <LookAlikeGame onExit={() => setActive(null)} />;
  if (active === 'build') return <BuildCharGame onExit={() => setActive(null)} />;
  if (active === 'strokes') return <StrokeGame onExit={() => setActive(null)} />;
  if (active === 'memory') return <MemoryGame onExit={() => setActive(null)} />;
  if (active === 'riddles') return <RiddleGame onExit={() => setActive(null)} />;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        <h1 className="font-display text-[1.6rem] font-semibold text-ink">
          {t('games.title').replace(' 遊戲', '')} <span className="text-accent">遊戲</span>
        </h1>
        <p className="mt-1 text-[14px] text-umber">{t('games.subtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setActive(g.id)}
            className="group rounded-2xl border border-line bg-surface p-6 text-left shadow-card transition-colors hover:border-accent-warm hover:bg-accent-soft/40"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-[1.25rem] font-semibold text-ink">
                {g.title} <span className="text-accent">{g.zh}</span>
              </h2>
              <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11.5px] font-medium text-umber">
                {t(g.timeKey)}
              </span>
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-umber">{t(g.descKey)}</p>
            <p className="mt-3 text-[13px] font-medium text-accent group-hover:text-accent-hover">{t('games.play')}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
