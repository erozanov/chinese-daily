import type { DatabaseSync } from 'node:sqlite';
import type {
  Task,
  Submission,
  SubmissionItem,
  LevelProgress,
  CalendarMark,
  Question,
  SkillTag,
  QuestionKind,
  ItemStatus,
} from '../shared/types.ts';

interface TaskRow {
  id: string;
  sequence: number;
  payload_json: string;
}

interface SubmissionRow {
  id: number;
  task_id: string;
  completed_at: string;
  completed_date: string;
  duration_seconds: number;
  correct_count: number;
  objective_total: number;
  score_percent: number;
  tutor_feedback: string | null;
}

interface ItemRow {
  id: number;
  submission_id: number;
  question_id: string;
  skill_tag: string;
  kind: string;
  user_answer_json: string;
  expected_answer_json: string | null;
  status: string;
  tutor_note: string | null;
}

interface ProgressRow {
  id: number;
  updated_at: string;
  current_hsk: string;
  overall_progress: number;
  reading_score: number;
  listening_score: number;
  grammar_score: number;
  vocabulary_score: number;
  writing_score: number;
  tutor_note: string;
}

function parseJsonSafe(s: string | null): unknown {
  if (s === null) return null;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export function rowToSubmission(r: SubmissionRow): Submission {
  return {
    id: r.id,
    taskId: r.task_id,
    completedAt: r.completed_at,
    completedDate: r.completed_date,
    durationSeconds: r.duration_seconds,
    correctCount: r.correct_count,
    objectiveTotal: r.objective_total,
    scorePercent: r.score_percent,
    tutorFeedback: r.tutor_feedback,
  };
}

export function rowToItem(r: ItemRow): SubmissionItem {
  return {
    id: r.id,
    submissionId: r.submission_id,
    questionId: r.question_id,
    skillTag: r.skill_tag as SkillTag,
    kind: r.kind as QuestionKind,
    userAnswer: parseJsonSafe(r.user_answer_json),
    expectedAnswer: parseJsonSafe(r.expected_answer_json),
    status: r.status as ItemStatus,
    tutorNote: r.tutor_note,
  };
}

export function rowToProgress(r: ProgressRow): LevelProgress {
  return {
    id: r.id,
    updatedAt: r.updated_at,
    currentHsk: r.current_hsk,
    overallProgress: r.overall_progress,
    readingScore: r.reading_score,
    listeningScore: r.listening_score,
    grammarScore: r.grammar_score,
    vocabularyScore: r.vocabulary_score,
    writingScore: r.writing_score,
    tutorNote: r.tutor_note,
  };
}

export function getTaskRow(db: DatabaseSync, id: string): TaskRow | undefined {
  return db.prepare('SELECT id, sequence, payload_json FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
}

export function getTaskById(db: DatabaseSync, id: string): Task | null {
  const row = getTaskRow(db, id);
  return row ? (JSON.parse(row.payload_json) as Task) : null;
}

/** The single unsubmitted task, or the most recently completed one when all caught up. */
export function getCurrentTask(db: DatabaseSync): { task: Task; isAllCaughtUp: boolean } | null {
  const active = db
    .prepare(
      `SELECT t.id, t.sequence, t.payload_json
       FROM tasks t LEFT JOIN submissions s ON s.task_id = t.id
       WHERE s.id IS NULL
       ORDER BY t.sequence ASC
       LIMIT 1`
    )
    .get() as TaskRow | undefined;
  if (active) {
    return { task: JSON.parse(active.payload_json) as Task, isAllCaughtUp: false };
  }
  const latest = db
    .prepare(
      `SELECT t.id, t.sequence, t.payload_json
       FROM tasks t JOIN submissions s ON s.task_id = t.id
       ORDER BY s.completed_at DESC
       LIMIT 1`
    )
    .get() as TaskRow | undefined;
  if (latest) {
    return { task: JSON.parse(latest.payload_json) as Task, isAllCaughtUp: true };
  }
  return null;
}

export function getSubmissionForTask(db: DatabaseSync, taskId: string): Submission | null {
  const row = db.prepare('SELECT * FROM submissions WHERE task_id = ?').get(taskId) as SubmissionRow | undefined;
  return row ? rowToSubmission(row) : null;
}

export function getItemsForSubmission(db: DatabaseSync, submissionId: number): SubmissionItem[] {
  const rows = db
    .prepare('SELECT * FROM submission_items WHERE submission_id = ? ORDER BY id ASC')
    .all(submissionId) as unknown as ItemRow[];
  return rows.map(rowToItem);
}

export function getLatestProgress(db: DatabaseSync): LevelProgress | null {
  const row = db.prepare('SELECT * FROM level_progress ORDER BY id DESC LIMIT 1').get() as ProgressRow | undefined;
  return row ? rowToProgress(row) : null;
}

export function getCalendarMarks(db: DatabaseSync): CalendarMark[] {
  const rows = db
    .prepare(
      `SELECT s.completed_date, s.task_id, s.score_percent, t.title
       FROM submissions s JOIN tasks t ON t.id = s.task_id
       ORDER BY s.completed_date ASC`
    )
    .all() as unknown as { completed_date: string; task_id: string; score_percent: number; title: string }[];
  return rows.map((r) => ({
    date: r.completed_date,
    taskId: r.task_id,
    taskTitle: r.title,
    scorePercent: r.score_percent,
  }));
}

const ANSWER_KEYS = ['correctOptionId', 'acceptedAnswers', 'correctOrder', 'acceptedSentences', 'modelAnswer', 'explanation', 'explanationEn'] as const;

/**
 * Strips answer keys from an unsubmitted task so they are only revealed after submission.
 * media.transcript stays (needed for Web Speech synthesis) but the UI keeps it hidden.
 */
export function sanitizeTask(task: Task): Task {
  const clone = JSON.parse(JSON.stringify(task)) as Task;
  for (const section of clone.sections) {
    for (const q of section.questions as Question[]) {
      for (const key of ANSWER_KEYS) {
        delete (q as unknown as Record<string, unknown>)[key];
      }
    }
  }
  return clone;
}
