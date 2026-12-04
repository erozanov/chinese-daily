// Demo-mode backend: runs entirely in the browser (localStorage) so the app
// works as a static site on GitHub Pages. Mirrors the Express API surface.
import type {
  Task,
  Submission,
  SubmissionItem,
  LevelProgress,
  CalendarMark,
  TaskStateResponse,
  TaskDetailResponse,
  SubmitRequest,
  SubmitResponse,
  VocabWord,
  AddWordRequest,
  Question,
} from '../../shared/types.ts';
import { allQuestions } from '../taskUtils.ts';
import { gradeQuestion } from '../../server/grade.ts';
import taskJson from '../../data/tasks/task-001.json';
import vocabJson from '../../data/vocabulary.json';

const TASK = taskJson as Task;
const ANSWER_KEYS = ['correctOptionId', 'acceptedAnswers', 'correctOrder', 'acceptedSentences', 'modelAnswer', 'explanation', 'explanationEn'];

function sanitize(task: Task): Task {
  const clone = JSON.parse(JSON.stringify(task)) as Task;
  for (const section of clone.sections) {
    for (const q of section.questions as Question[]) {
      for (const key of ANSWER_KEYS) delete (q as unknown as Record<string, unknown>)[key];
    }
  }
  return clone;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

interface StoredSubmission {
  submission: Submission;
  items: SubmissionItem[];
}

function getSubmission(taskId: string): StoredSubmission | null {
  return read<StoredSubmission | null>(`demo:submission:${taskId}`, null);
}

function seedProgress(): LevelProgress {
  return {
    id: 1,
    updatedAt: new Date().toISOString(),
    currentHsk: 'HSK1',
    overallProgress: 10,
    readingScore: 12,
    listeningScore: 12,
    grammarScore: 10,
    vocabularyScore: 15,
    writingScore: 10,
    tutorNote:
      'Welcome to Chinese Daily! This is your HSK1 baseline — it will be calibrated as you complete your first tasks. 加油！',
  };
}

function getProgress(): LevelProgress {
  return read<LevelProgress>('demo:progress', seedProgress());
}

function getCalendarMarks(): CalendarMark[] {
  const stored = getSubmission(TASK.id);
  if (!stored) return [];
  return [
    {
      date: stored.submission.completedDate,
      taskId: TASK.id,
      taskTitle: TASK.title,
      scorePercent: stored.submission.scorePercent,
    },
  ];
}

export function demoFetchState(): TaskStateResponse {
  const stored = getSubmission(TASK.id);
  return {
    currentTask: stored ? TASK : sanitize(TASK),
    currentSubmission: stored?.submission ?? null,
    currentItems: stored?.items ?? [],
    isAllCaughtUp: stored !== null,
    latestProgress: getProgress(),
    calendarMarks: getCalendarMarks(),
  };
}

export function demoFetchTask(id: string): TaskDetailResponse {
  if (id !== TASK.id) throw new Error(`Task "${id}" not found`);
  const stored = getSubmission(TASK.id);
  return {
    task: stored ? TASK : sanitize(TASK),
    submission: stored?.submission ?? null,
    items: stored?.items ?? [],
  };
}

export function demoSubmitTask(id: string, body: SubmitRequest): SubmitResponse {
  if (id !== TASK.id) throw new Error(`Task "${id}" not found`);
  if (getSubmission(TASK.id)) {
    const err = new Error('This task has already been submitted and cannot be retaken.') as Error & { status: number };
    err.status = 409;
    throw err;
  }

  const questions = allQuestions(TASK);
  const graded = questions.map((q) => ({ q, result: gradeQuestion(q, body.answers[q.id]) }));
  const objective = graded.filter((g) => g.q.kind !== 'short_writing');
  const correctCount = objective.filter((g) => g.result.status === 'correct').length;
  const objectiveTotal = objective.length;
  const scorePercent = objectiveTotal > 0 ? Math.round((correctCount / objectiveTotal) * 100) : 0;
  const now = new Date().toISOString();

  const submission: Submission = {
    id: 1,
    taskId: TASK.id,
    completedAt: now,
    completedDate: body.localDate,
    durationSeconds: Math.max(0, Math.round(body.durationSeconds)),
    correctCount,
    objectiveTotal,
    scorePercent,
    tutorFeedback: null,
  };
  const items: SubmissionItem[] = graded.map(({ q, result }, i) => ({
    id: i + 1,
    submissionId: 1,
    questionId: q.id,
    skillTag: q.skillTag,
    kind: q.kind,
    userAnswer: result.userAnswer,
    expectedAnswer: result.expectedAnswer,
    status: result.status,
    tutorNote: null,
  }));

  write(`demo:submission:${TASK.id}`, { submission, items });
  return { task: TASK, submission, items, calendarMarks: getCalendarMarks() };
}

// ---------- vocabulary ----------

interface SeedWordRow {
  zh: string;
  pinyin: string;
  ru: string;
  en?: string;
  exampleZh?: string;
  exampleRu?: string;
  exampleEn?: string;
}

function baseWords(): VocabWord[] {
  const seen = new Set<string>();
  const words: VocabWord[] = [];
  let id = 1;
  for (const w of vocabJson as SeedWordRow[]) {
    if (seen.has(w.zh)) continue;
    seen.add(w.zh);
    words.push({
      id: id++,
      zh: w.zh,
      pinyin: w.pinyin,
      ru: w.ru,
      en: w.en ?? null,
      exampleZh: w.exampleZh ?? null,
      exampleRu: w.exampleRu ?? null,
      exampleEn: w.exampleEn ?? null,
      source: 'seed',
      createdAt: '2026-12-03T00:00:00.000Z',
    });
  }
  for (const v of TASK.vocabulary ?? []) {
    if (seen.has(v.zh)) continue;
    seen.add(v.zh);
    words.push({
      id: id++,
      zh: v.zh,
      pinyin: v.pinyin,
      ru: v.ru ?? null,
      en: v.en ?? null,
      exampleZh: null,
      exampleRu: null,
      exampleEn: null,
      source: TASK.id,
      createdAt: '2026-12-03T00:00:00.000Z',
    });
  }
  return words;
}

function getCustomWords(): VocabWord[] {
  return read<VocabWord[]>('demo:customWords', []);
}

export function demoFetchVocabulary(): VocabWord[] {
  return [...getCustomWords(), ...baseWords()];
}

export function demoAddWord(body: AddWordRequest): { word: VocabWord } {
  const zh = body.zh.trim();
  if (baseWords().some((w) => w.zh === zh) || getCustomWords().some((w) => w.zh === zh)) {
    const err = new Error(`${zh} is already in the dictionary.`) as Error & { status: number };
    err.status = 409;
    throw err;
  }
  const word: VocabWord = {
    id: 1000 + Date.now(),
    zh,
    pinyin: body.pinyin.trim(),
    ru: body.ru?.trim() || null,
    en: body.en?.trim() || null,
    exampleZh: body.exampleZh?.trim() || null,
    exampleRu: body.exampleRu?.trim() || null,
    exampleEn: body.exampleEn?.trim() || null,
    source: 'custom',
    createdAt: new Date().toISOString(),
  };
  write('demo:customWords', [word, ...getCustomWords()]);
  return { word };
}

export function demoDeleteWord(id: number): void {
  write('demo:customWords', getCustomWords().filter((w) => w.id !== id));
}

// ---------- game results ----------

const GAME_NAMES: Record<string, { en: string; ru: string }> = {
  lookalike: { en: 'Lookalikes?', ru: 'Одно лицо?' },
  build: { en: 'Character Builder', ru: 'Конструктор иероглифов' },
  strokes: { en: 'Stroke Practice', ru: 'Прописи' },
  memory: { en: 'Pairs', ru: 'Пары' },
  riddles: { en: 'Guess the Word', ru: 'Угадай слово' },
};

export function demoPostGameResult(
  game: string,
  correct: number,
  total: number,
  lang: 'en' | 'ru'
): { applied: boolean; vocabularyScore: number | null } {
  const progress = getProgress();
  const accuracy = total > 0 ? correct / total : 0;
  const applied = accuracy >= 0.7;
  const nextScore = applied ? Math.min(100, progress.vocabularyScore + 1) : progress.vocabularyScore;
  const pct = Math.round(accuracy * 100);
  const name = GAME_NAMES[game]?.[lang] ?? game;
  const note = applied
    ? lang === 'ru'
      ? `Игра «${name}»: ${correct}/${total} (${pct}%) — словарный запас +1.`
      : `Game "${name}": ${correct}/${total} (${pct}%) — vocabulary +1.`
    : lang === 'ru'
      ? `Игра «${name}»: ${correct}/${total} (${pct}%). Продолжайте — результат засчитается при 70%+.`
      : `Game "${name}": ${correct}/${total} (${pct}%). Keep going — 70%+ counts towards the tracker.`;
  write('demo:progress', { ...progress, vocabularyScore: nextScore, tutorNote: note, updatedAt: new Date().toISOString() });
  return { applied, vocabularyScore: nextScore };
}
