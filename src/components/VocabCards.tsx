import { useEffect, useState } from 'react';
import type { VocabItem } from '../../shared/types.ts';
import { pickVoice, speakText } from '../speech.ts';
import { pick, useLang, useT } from '../i18n.tsx';

interface Props {
  items: VocabItem[];
  taskId: string;
}

type Mark = 'known' | 'again';
type Marks = Record<string, Mark>;

function loadMarks(taskId: string): Marks {
  try {
    return JSON.parse(localStorage.getItem(`vocab-${taskId}`) ?? '{}') as Marks;
  } catch {
    return {};
  }
}

export default function VocabCards({ items, taskId }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [marks, setMarks] = useState<Marks>(() => loadMarks(taskId));
  const [flipped, setFlipped] = useState<string | null>(null);
  const [noticeKey, setNoticeKey] = useState<ReturnType<typeof pickVoice>['noticeKey']>(null);

  useEffect(() => {
    localStorage.setItem(`vocab-${taskId}`, JSON.stringify(marks));
  }, [marks, taskId]);

  if (items.length === 0) return null;

  const knownCount = items.filter((i) => marks[i.zh] === 'known').length;

  const speak = (zh: string) => {
    const pick = pickVoice();
    setNoticeKey(pick.noticeKey);
    speakText(zh, { lang: 'zh-TW', rate: 0.9, voice: pick.voice });
  };

  const mark = (zh: string, value: Mark) => {
    setMarks((prev) => ({ ...prev, [zh]: value }));
    setFlipped(null);
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.15rem] font-semibold text-ink">
          {t('vocab.title')} <span className="text-accent">今日單詞</span>
        </h2>
        <span className="rounded-full border border-line bg-subtle px-3 py-1 text-[12.5px] font-medium text-umber">
          {t('vocab.learned')} {knownCount} / {items.length}
        </span>
      </div>
      <p className="mb-4 text-[13.5px] text-muted">
        {t('vocab.instruction')}
      </p>
      {noticeKey && <p className="mb-3 text-[12.5px] leading-snug text-ochre">{t(noticeKey)}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.map((item) => {
          const isFlipped = flipped === item.zh;
          const m = marks[item.zh];
          return (
            <div
              key={item.zh}
              className={`relative rounded-xl border p-3.5 transition-colors ${
                m === 'known'
                  ? 'border-sage-border bg-sage-bg'
                  : m === 'again'
                    ? 'border-ochre-border bg-ochre-bg'
                    : 'border-line bg-subtle/50 hover:bg-accent-soft/60'
              }`}
            >
              <button
                type="button"
                onClick={() => setFlipped(isFlipped ? null : item.zh)}
                className="block w-full text-left"
              >
                <span className="block font-display text-[1.5rem] leading-tight text-ink">{item.zh}</span>
                {isFlipped ? (
                  <span className="mt-1 block">
                    <span className="pinyin block text-umber">{item.pinyin}</span>
                    <span className="block text-[13px] text-ink">{pick(lang, item.en, item.ru)}</span>
                  </span>
                ) : (
                  <span className="mt-1 block text-[12px] text-muted">{t('vocab.tap')}</span>
                )}
              </button>

              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speak(item.zh)}
                  title={t('vocab.listen')}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-accent hover:bg-accent-soft transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  </svg>
                </button>
                {isFlipped && (
                  <>
                    <button
                      type="button"
                      onClick={() => mark(item.zh, 'known')}
                      className="rounded-md border border-sage-border bg-sage-bg px-2 py-1 text-[11.5px] font-medium text-sage hover:opacity-80"
                    >
                      {t('vocab.know')}
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(item.zh, 'again')}
                      className="rounded-md border border-ochre-border bg-ochre-bg px-2 py-1 text-[11.5px] font-medium text-ochre hover:opacity-80"
                    >
                      {t('vocab.again')}
                    </button>
                  </>
                )}
                {!isFlipped && m === 'known' && <span className="text-[11px] font-medium text-sage">{t('vocab.known')}</span>}
                {!isFlipped && m === 'again' && <span className="text-[11px] font-medium text-ochre">{t('vocab.repeat')}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
