import { useCallback, useEffect, useState } from 'react';
import type {
  Task,
  Submission,
  SubmissionItem,
  LevelProgress,
  CalendarMark,
} from '../shared/types.ts';
import { fetchState, fetchTask, submitTask, ApiError, todayLocal } from './api.ts';
import { useT } from './i18n.tsx';
import Header from './components/Header.tsx';
import TaskView from './components/TaskView.tsx';
import DictionaryPage from './components/DictionaryPage.tsx';
import GamesPage from './games/GamesPage.tsx';
import ProgressCard from './components/ProgressCard.tsx';
import CalendarCard from './components/CalendarCard.tsx';
import { lazy, Suspense } from 'react';

const NotesPage = lazy(() => import('./notes/NotesPage.tsx'));
const SharePage = lazy(() => import('./notes/SharePage.tsx'));
const CanvasPage = lazy(() => import('./canvas/CanvasPage.tsx'));

interface AppData {
  task: Task | null;
  submission: Submission | null;
  items: SubmissionItem[];
  isAllCaughtUp: boolean;
  latestProgress: LevelProgress | null;
  calendarMarks: CalendarMark[];
}

export default function App() {
  const t = useT();
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyView, setHistoryView] = useState<{ task: Task; submission: Submission; items: SubmissionItem[] } | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showPinyin, setShowPinyin] = useState(() => localStorage.getItem('show-pinyin') === '1');
  const [view, setView] = useState<'task' | 'dictionary' | 'games' | 'notes' | 'canvas'>('task');
  const [sharePayload, setSharePayload] = useState<string | null>(() => {
    const m = window.location.hash.match(/^#share=(.+)$/);
    return m ? m[1] : null;
  });

  useEffect(() => {
    const onHash = () => {
      const m = window.location.hash.match(/^#share=(.+)$/);
      setSharePayload(m ? m[1] : null);
    };
    window.addEventListener('hashchange', onHash);
    // Warm the Notes/Canvas chunks at startup so the first open doesn't re-trigger
    // vite dependency re-optimization (which reloads the page).
    void import('./notes/NotesPage.tsx');
    void import('./canvas/CanvasPage.tsx');
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('show-pinyin', showPinyin);
    localStorage.setItem('show-pinyin', showPinyin ? '1' : '0');
    return () => document.body.classList.remove('show-pinyin');
  }, [showPinyin]);

  const loadState = useCallback(async () => {
    try {
      const state = await fetchState();
      setData({
        task: state.currentTask,
        submission: state.currentSubmission,
        items: state.currentItems,
        isAllCaughtUp: state.isAllCaughtUp,
        latestProgress: state.latestProgress,
        calendarMarks: state.calendarMarks,
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your task.');
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const openHistoryTask = useCallback(async (taskId: string) => {
    setHistoryLoading(true);
    try {
      const detail = await fetchTask(taskId);
      if (detail.submission) {
        setHistoryView({ task: detail.task, submission: detail.submission, items: detail.items });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the completed task.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const backToCurrent = useCallback(() => {
    setHistoryView(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubmit = useCallback(
    async (answers: Record<string, unknown>, durationSeconds: number) => {
      if (!data?.task) return;
      try {
        const res = await submitTask(data.task.id, { answers, durationSeconds, localDate: todayLocal() });
        setData((prev) =>
          prev
            ? {
                ...prev,
                task: res.task,
                submission: res.submission,
                items: res.items,
                isAllCaughtUp: true,
                calendarMarks: res.calendarMarks,
              }
            : prev
        );
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          // Already submitted elsewhere — reload the graded state.
          await loadState();
          return;
        }
        throw err;
      }
    },
    [data?.task, loadState]
  );

  const viewingHistory = historyView !== null;
  const activeTask = viewingHistory ? historyView.task : data?.task ?? null;
  const activeSubmission = viewingHistory ? historyView.submission : data?.submission ?? null;
  const activeItems = viewingHistory ? historyView.items : data?.items ?? [];

  if (sharePayload) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-canvas text-muted">Loading…</div>
        }
      >
        <SharePage payload={sharePayload} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Header
        currentHsk={data?.latestProgress?.currentHsk ?? 'HSK1'}
        targetHsk="HSK6"
        view={view}
        onViewChange={setView}
        viewingHistory={viewingHistory}
        historyTitle={viewingHistory ? historyView.task.title : undefined}
        showPinyin={showPinyin}
        onTogglePinyin={() => setShowPinyin((v) => !v)}
        onBackToCurrent={backToCurrent}
      />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-6 rounded-xl border border-rust-border bg-rust-bg px-5 py-4 text-rust">
            {error}
          </div>
        )}

        {view === 'dictionary' ? (
          <DictionaryPage />
        ) : view === 'games' ? (
          <div className="mx-auto max-w-3xl">
            <GamesPage />
          </div>
        ) : view === 'notes' ? (
          <div className="mx-auto max-w-3xl">
            <Suspense fallback={<div className="py-24 text-center text-muted">Loading…</div>}>
              <NotesPage />
            </Suspense>
          </div>
        ) : view === 'canvas' ? (
          <Suspense fallback={<div className="py-24 text-center text-muted">Loading…</div>}>
            <CanvasPage />
          </Suspense>
        ) : (
          <>
            {!data && !error && <div className="py-24 text-center text-muted">{t('app.loading')}</div>}

            {data && (
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
                <div className="min-w-0">
                  {activeTask ? (
                    <TaskView
                      key={`${activeTask.id}-${activeSubmission ? 'review' : 'active'}`}
                      task={activeTask}
                      submission={activeSubmission}
                      items={activeItems}
                      isAllCaughtUp={!viewingHistory && data.isAllCaughtUp}
                      viewingHistory={viewingHistory}
                      historyLoading={historyLoading}
                      onSubmit={handleSubmit}
                      onBackToCurrent={backToCurrent}
                    />
                  ) : (
                    <div className="rounded-2xl border border-line bg-surface p-10 text-center shadow-card">
                      <p className="font-display text-xl text-ink">{t('app.noTasks')}</p>
                      <p className="mt-2 text-umber">{t('app.noTasksHint')}</p>
                    </div>
                  )}
                </div>

                <aside className="space-y-6 lg:sticky lg:top-6">
                  <ProgressCard progress={data.latestProgress} />
                  <CalendarCard
                    marks={data.calendarMarks}
                    activeTaskId={activeTask?.id ?? null}
                    onOpenTask={openHistoryTask}
                  />
                </aside>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
