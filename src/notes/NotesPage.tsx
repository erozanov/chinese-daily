import { useEffect, useState, Suspense, lazy } from 'react';
import { fetchNotes, saveNote, type NoteSummary } from './api.ts';
import { plainTextFromBlocks } from './blocks.tsx';
import { LESSONS, buildLessonBlocks } from './lessonTemplate.ts';
import { useT } from '../i18n.tsx';

const NoteEditor = lazy(() => import('./NoteEditor.tsx'));

export default function NotesPage() {
  const t = useT();
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchNotes()
      .then(setNotes)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load notes.'));
  }, []);

  const createNote = async () => {
    const note = await saveNote({ title: t('notes.untitled'), blocks: [{ type: 'paragraph' }], textPreview: '' });
    setOpenId(note.id);
  };

  const createFromLesson = async (n: number) => {
    const lesson = LESSONS.find((l) => l.n === n);
    if (!lesson) return;
    const blocks = buildLessonBlocks(lesson);
    const note = await saveNote({
      title: `第${lesson.n}課 ${lesson.title}`,
      blocks,
      textPreview: plainTextFromBlocks(blocks as never),
    });
    setOpenId(note.id);
  };

  if (openId) {
    return (
      <Suspense fallback={<div className="py-16 text-center text-muted">{t('notes.loading')}</div>}>
        <NoteEditor noteId={openId} onBack={() => { setOpenId(null); refresh(); }} />
      </Suspense>
    );
  }

  function refresh() {
    fetchNotes().then(setNotes).catch(() => undefined);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[1.6rem] font-semibold text-ink">
              {t('notes.title').replace(' 筆記', '')} <span className="text-accent">筆記</span>
            </h1>
            <p className="mt-1 text-[14px] text-umber">{t('notes.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={createNote}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
          >
            {t('notes.new')}
          </button>
          <select
            defaultValue=""
            onChange={(e) => {
              const n = Number(e.target.value);
              if (n) void createFromLesson(n);
              e.target.value = '';
            }}
            className="rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm font-medium text-umber hover:bg-subtle transition-colors cursor-pointer"
          >
            <option value="">{t('notes.fromLesson')}</option>
            {LESSONS.map((l) => (
              <option key={l.n} value={l.n}>
                {t('notes.lessonOption')} {l.n} · {l.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rust-border bg-rust-bg px-5 py-4 text-rust">{error}</div>}

      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        {notes === null ? (
          <p className="text-muted">{t('notes.loading')}</p>
        ) : notes.length === 0 ? (
          <p className="text-[14px] text-muted">{t('notes.empty')}</p>
        ) : (
          <div>
            {notes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setOpenId(n.id)}
                className="block w-full border-t border-line px-2 py-4 text-left transition-colors first:border-t-0 hover:bg-subtle/60 rounded-lg"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[1.15rem] font-semibold text-ink">{n.title || t('notes.untitled')}</span>
                  <span className="shrink-0 text-[12px] text-muted">{n.updatedAt.slice(0, 10)}</span>
                </div>
                {n.textPreview && <p className="mt-0.5 truncate text-[13.5px] text-umber">{n.textPreview}</p>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export { plainTextFromBlocks };
