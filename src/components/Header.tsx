import { useLang, useT } from '../i18n.tsx';
import { DEMO } from '../notes/mode.ts';

interface HeaderProps {
  currentHsk: string;
  targetHsk: string;
  view: 'task' | 'dictionary' | 'games' | 'notes' | 'canvas';
  onViewChange: (view: 'task' | 'dictionary' | 'games' | 'notes' | 'canvas') => void;
  viewingHistory: boolean;
  historyTitle?: string;
  showPinyin: boolean;
  onTogglePinyin: () => void;
  onBackToCurrent: () => void;
}

export default function Header({ currentHsk, targetHsk, view, onViewChange, viewingHistory, historyTitle, showPinyin, onTogglePinyin, onBackToCurrent }: HeaderProps) {
  const t = useT();
  const { lang, setLang } = useLang();

  return (
    <header className="border-b border-line bg-canvas/90 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink whitespace-nowrap">
            Chinese Daily
          </span>
          <span className="font-display text-lg text-accent hidden sm:inline">每日中文</span>
        </div>

        <nav className="flex items-center rounded-full border border-line bg-surface p-0.5">
          {(
            [
              { id: 'task', label: t('header.task') },
              { id: 'dictionary', label: t('header.dictionary') },
              { id: 'games', label: t('header.games') },
              { id: 'notes', label: t('header.notes') },
              // tldraw requires a production license on public origins — canvas stays local-only
              ...(DEMO ? [] : [{ id: 'canvas', label: t('header.canvas') } as const]),
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onViewChange(tab.id)}
              className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                view === tab.id ? 'bg-accent text-white' : 'text-umber hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
            title={t('header.langTitle')}
            className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-semibold text-umber hover:border-line-strong hover:text-ink transition-colors"
          >
            {lang === 'en' ? 'EN' : 'RU'}
          </button>
          <button
            type="button"
            onClick={onTogglePinyin}
            title={t('header.pinyinTitle')}
            className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors ${
              showPinyin
                ? 'border-accent-warm bg-accent-soft text-accent'
                : 'border-line bg-surface text-muted hover:border-line-strong hover:text-umber'
            }`}
          >
            拼音
          </button>
          {viewingHistory && view === 'task' && (
            <button
              onClick={onBackToCurrent}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
            >
              {t('header.backToCurrent')}
            </button>
          )}
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 text-[13px] font-medium text-umber whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-warm" />
            {currentHsk} → {targetHsk}
          </span>
        </div>
      </div>
      {viewingHistory && view === 'task' && (
        <div className="border-t border-line bg-subtle/70">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <p className="text-sm text-umber truncate">
              {t('header.reviewing')}{historyTitle ? <span className="font-medium text-ink"> · 《{historyTitle}》</span> : null}
            </p>
            <button onClick={onBackToCurrent} className="md:hidden text-sm font-medium text-accent hover:text-accent-hover whitespace-nowrap">
              {t('header.backToCurrent')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
