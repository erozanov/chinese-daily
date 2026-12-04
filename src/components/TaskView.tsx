import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Task,
  Submission,
  SubmissionItem,
  TaskSection,
  SectionType,
} from '../../shared/types.ts';
import { allQuestions } from '../taskUtils.ts';
import { isAnswered, itemsByQuestion, splitSentences } from '../utils.ts';
import { pick, useLang, useT } from '../i18n.tsx';
import AudioPlayer from './AudioPlayer.tsx';
import TranscriptPanel from './TranscriptPanel.tsx';
import SpeakPractice from './SpeakPractice.tsx';
import KeyPhrases from './KeyPhrases.tsx';
import VocabCards from './VocabCards.tsx';
import ReadingPassageView from './ReadingPassageView.tsx';
import ResultsSummary from './ResultsSummary.tsx';
import ConfirmModal from './ConfirmModal.tsx';
import QuestionBlock from './QuestionBlock.tsx';

interface TaskViewProps {
  task: Task;
  submission: Submission | null;
  items: SubmissionItem[];
  isAllCaughtUp: boolean;
  viewingHistory: boolean;
  historyLoading: boolean;
  onSubmit: (answers: Record<string, unknown>, durationSeconds: number) => Promise<void>;
  onBackToCurrent: () => void;
}

const SECTION_META: Record<SectionType, { label: string; icon: JSX.Element }> = {
  warmup: {
    label: 'Warm-up',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    ),
  },
  listening: {
    label: 'Listening',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></svg>
    ),
  },
  reading: {
    label: 'Reading',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
    ),
  },
  grammar: {
    label: 'Grammar',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
    ),
  },
  writing: {
    label: 'Writing',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M16 13H8M16 17H8M10 9H8" /></svg>
    ),
  },
};

export default function TaskView({
  task,
  submission,
  items,
  isAllCaughtUp,
  viewingHistory,
  historyLoading,
  onSubmit,
  onBackToCurrent,
}: TaskViewProps) {
  const questions = useMemo(() => allQuestions(task), [task]);
  const t = useT();
  const { lang } = useLang();
  const reviewByQuestion = useMemo(() => itemsByQuestion(items), [items]);
  const locked = submission !== null;

  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const startRef = useRef(Date.now());
  const summaryRef = useRef<HTMLDivElement>(null);

  const answeredCount = questions.filter((q) => isAnswered(answers[q.id])).length;

  // Scroll to the results banner right after a fresh submission
  useEffect(() => {
    if (submission && summaryRef.current) {
      summaryRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [submission]);

  const valueFor = (qid: string): unknown => {
    if (locked) return reviewByQuestion.get(qid)?.userAnswer ?? '';
    return answers[qid];
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const durationSeconds = Math.round((Date.now() - startRef.current) / 1000);
      await onSubmit(answers, durationSeconds);
      setShowConfirm(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestion = (q: (typeof questions)[number], index: number) => {
    const review = locked ? reviewByQuestion.get(q.id) ?? null : null;
    return (
      <QuestionBlock
        key={q.id}
        question={q}
        index={index}
        value={valueFor(q.id)}
        onChange={(v: unknown) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
        review={review}
      />
    );
  };

  const renderSection = (section: TaskSection, sectionIndex: number, questionOffset: number) => {
    const meta = SECTION_META[section.type];
    return (
      <section key={section.id} className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            {meta.icon}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[1.15rem] font-semibold text-ink">
              {sectionIndex + 1}. {pick(lang, section.titleEn, section.title)}
            </h3>
            <p className="text-[13px] text-muted">~{section.estimatedMinutes} {t('task.min')}</p>
          </div>
        </div>

        {section.instructions && <p className="mb-4 text-[14.5px] leading-relaxed text-umber">{pick(lang, section.instructionsEn, section.instructions)}</p>}

        {section.keyPhrases && section.keyPhrases.length > 0 && <KeyPhrases phrases={section.keyPhrases} />}

        {section.type === 'listening' && section.media && (
          <div className="mb-5">
            <AudioPlayer media={section.media} />
            <TranscriptPanel media={section.media} locked={locked} />
            <SpeakPractice sentences={splitSentences(section.media.transcript).slice(0, 3)} media={section.media} />
          </div>
        )}

        {section.type === 'reading' && section.readingPassage && (
          <div className="mb-5">
            <ReadingPassageView passage={section.readingPassage} />
          </div>
        )}

        <div className="space-y-6">{section.questions.map((q, i) => renderQuestion(q, questionOffset + i))}</div>
      </section>
    );
  };

  let questionOffset = 0;
  const sectionOffsets = task.sections.map((s) => {
    const offset = questionOffset;
    questionOffset += s.questions.length;
    return offset;
  });

  return (
    <div className="space-y-6">
      {viewingHistory && (
        <div className="flex items-center justify-between rounded-xl border border-line bg-subtle px-5 py-3.5">
          <p className="text-sm text-umber">{t('task.reviewReadonly')}</p>
          <button
            type="button"
            onClick={onBackToCurrent}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft transition-colors"
          >
            ← К текущему заданию
          </button>
        </div>
      )}

      {isAllCaughtUp && !viewingHistory && (
        <div className="rounded-xl border border-accent-warm/50 bg-accent-soft px-5 py-4">
          <p className="font-display text-[1.05rem] font-semibold text-ink">{t('task.caughtUpTitle')}</p>
          <p className="mt-1 text-sm leading-relaxed text-umber">{t('task.caughtUpBody')}</p>
        </div>
      )}

      {submission && (
        <div ref={summaryRef} className="scroll-mt-24">
          <ResultsSummary submission={submission} items={items} questions={questions} />
        </div>
      )}

      {task.vocabulary && task.vocabulary.length > 0 && <VocabCards items={task.vocabulary} taskId={task.id} />}

      {/* Task header */}
      <header className="rounded-2xl border border-line bg-surface p-7 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-accent px-3 py-1 text-[12px] font-semibold text-white">
            {t('task.task')} {String(task.sequence).padStart(3, '0')}
          </span>
          <span className="rounded-full border border-line bg-subtle px-3 py-1 text-[12px] font-medium text-umber">
            {task.targetHsk}
          </span>
          <span className="rounded-full border border-line bg-subtle px-3 py-1 text-[12px] font-medium text-umber">
            ~{task.estimatedMinutes} {t('task.min')}
          </span>
        </div>
        <h1 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
          《{task.title}》
        </h1>
        <p className="mt-1.5 text-[15px] text-umber">{pick(lang, task.subtitleEn, task.subtitle)}</p>
        {task.focusTopics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {task.focusTopics.map((t) => (
              <span key={t} className="rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-accent">
                {t}
              </span>
            ))}
          </div>
        )}
        {!locked && (
          <p className="mt-4 border-t border-line pt-3 text-[13px] text-muted">
            {t('task.answered')}: {answeredCount} / {questions.length}
          </p>
        )}
      </header>

      {task.sections.map((section, i) => renderSection(section, i, sectionOffsets[i]))}

      {/* Submit bar */}
      {!locked && (
        <div className="sticky bottom-4 z-20">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface/95 px-6 py-4 shadow-lift backdrop-blur">
            <p className="text-sm text-umber">
              {t('task.answered')}: <span className="font-semibold text-ink">{answeredCount}</span> / {questions.length}
            </p>
            <div className="flex items-center gap-3">
              {submitError && <p className="text-sm text-rust">{submitError}</p>}
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                disabled={submitting || historyLoading}
                className="rounded-xl bg-accent px-6 py-3 text-[15px] font-semibold text-white shadow-card hover:bg-accent-hover transition-colors disabled:opacity-60"
              >
                {t('task.submit')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirm && (
        <ConfirmModal
          answered={answeredCount}
          total={questions.length}
          submitting={submitting}
          onConfirm={handleConfirmSubmit}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  );
}
