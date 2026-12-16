import express from 'express';
import { openDb } from './db.ts';
import { allQuestions } from './validate.ts';
import { gradeQuestion } from './grade.ts';
import {
  getCurrentTask,
  getTaskById,
  getSubmissionForTask,
  getItemsForSubmission,
  getLatestProgress,
  getCalendarMarks,
  sanitizeTask,
  rowToSubmission,
  rowToItem,
} from './repo.ts';
import type { SubmitRequest, Submission, SubmissionItem, VocabWord, AddWordRequest } from '../shared/types.ts';

const PORT = Number(process.env.PORT ?? 3001);
const db = openDb();
const app = express();
app.use(express.json({ limit: '1mb' }));

// Raw binary endpoints for media uploads (larger limit, single buffer)
app.use(['/api/notes/audio', '/api/notes/media'], express.raw({ type: () => true, limit: '40mb' }));

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

interface WordRow {
  id: number;
  zh: string;
  pinyin: string;
  ru: string | null;
  en: string | null;
  example_zh: string | null;
  example_ru: string | null;
  example_en: string | null;
  source: string;
  created_at: string;
}

function rowToWord(r: WordRow): VocabWord {
  return {
    id: r.id,
    zh: r.zh,
    pinyin: r.pinyin,
    ru: r.ru,
    en: r.en,
    exampleZh: r.example_zh,
    exampleRu: r.example_ru,
    exampleEn: r.example_en,
    source: r.source,
    createdAt: r.created_at,
  };
}

app.get('/api/vocabulary', (_req, res) => {
  const rows = db
    .prepare(`SELECT * FROM vocab_words ORDER BY CASE WHEN source = 'custom' THEN 0 ELSE 1 END, id ASC`)
    .all() as unknown as WordRow[];
  res.json({ words: rows.map(rowToWord) });
});

app.post('/api/vocabulary', (req, res) => {
  const body = req.body as Partial<AddWordRequest>;
  const zh = typeof body.zh === 'string' ? body.zh.trim() : '';
  const pinyin = typeof body.pinyin === 'string' ? body.pinyin.trim() : '';
  const ru = typeof body.ru === 'string' && body.ru.trim() ? body.ru.trim() : null;
  const en = typeof body.en === 'string' && body.en.trim() ? body.en.trim() : null;
  const exampleZh = typeof body.exampleZh === 'string' && body.exampleZh.trim() ? body.exampleZh.trim() : null;
  const exampleRu = typeof body.exampleRu === 'string' && body.exampleRu.trim() ? body.exampleRu.trim() : null;
  const exampleEn = typeof body.exampleEn === 'string' && body.exampleEn.trim() ? body.exampleEn.trim() : null;

  if (!zh || !CJK_RE.test(zh)) {
    res.status(400).json({ error: 'Characters are required and must contain Chinese characters. / Поле «иероглифы» обязательно.' });
    return;
  }
  if (!pinyin) {
    res.status(400).json({ error: 'Pinyin with tones is required. / Укажите пиньинь с тонами.' });
    return;
  }
  if (!ru && !en) {
    res.status(400).json({ error: 'A translation is required. / Укажите перевод.' });
    return;
  }
  if (exampleZh && !CJK_RE.test(exampleZh)) {
    res.status(400).json({ error: 'The example must contain Chinese characters. / Пример должен содержать иероглифы.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM vocab_words WHERE zh = ?').get(zh) as { id: number } | undefined;
  if (existing) {
    res.status(409).json({ error: `${zh} is already in the dictionary. / Слово ${zh} уже есть в словаре.` });
    return;
  }

  const info = db
    .prepare('INSERT INTO vocab_words (zh, pinyin, ru, en, example_zh, example_ru, example_en, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(zh, pinyin, ru ?? '', en, exampleZh, exampleRu, exampleEn, 'custom', new Date().toISOString());
  const row = db.prepare('SELECT * FROM vocab_words WHERE id = ?').get(Number(info.lastInsertRowid)) as unknown as WordRow;
  res.status(201).json({ word: rowToWord(row) });
});

app.delete('/api/vocabulary/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT source FROM vocab_words WHERE id = ?').get(id) as { source: string } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Слово не найдено.' });
    return;
  }
  if (row.source !== 'custom') {
    res.status(400).json({ error: 'Удалять можно только слова, добавленные вами.' });
    return;
  }
  db.prepare('DELETE FROM vocab_words WHERE id = ?').run(id);
  res.status(204).end();
});

const GAME_NAMES: Record<string, { en: string; ru: string }> = {
  lookalike: { en: 'Lookalikes?', ru: 'Одно лицо?' },
  build: { en: 'Character Builder', ru: 'Конструктор иероглифов' },
  strokes: { en: 'Stroke Practice', ru: 'Прописи' },
  memory: { en: 'Pairs', ru: 'Пары' },
  riddles: { en: 'Guess the Word', ru: 'Угадай слово' },
};

/** Records a finished game session; strong sessions gently raise the vocabulary sub-skill. */
app.post('/api/games/result', (req, res) => {

  const body = req.body as { game?: string; correct?: number; total?: number; lang?: string };
  const game = typeof body.game === 'string' ? body.game : '';
  const lang = body.lang === 'ru' ? 'ru' : 'en';
  const correct = Number.isFinite(body.correct) ? Math.max(0, Math.round(body.correct as number)) : 0;
  const total = Number.isFinite(body.total) ? Math.max(0, Math.round(body.total as number)) : 0;

  if (!GAME_NAMES[game] || total <= 0 || correct > total) {
    res.status(400).json({ error: 'Invalid game result.' });
    return;
  }

  const latest = getLatestProgress(db);
  if (!latest) {
    res.json({ applied: false, vocabularyScore: null });
    return;
  }

  const accuracy = correct / total;
  const applied = accuracy >= 0.7;
  const nextScore = applied ? Math.min(100, latest.vocabularyScore + 1) : latest.vocabularyScore;
  const pct = Math.round(accuracy * 100);
  const name = GAME_NAMES[game][lang];
  const note = applied
    ? lang === 'ru'
      ? `Игра «${name}»: ${correct}/${total} (${pct}%) — словарный запас +1.`
      : `Game "${name}": ${correct}/${total} (${pct}%) — vocabulary +1.`
    : lang === 'ru'
      ? `Игра «${name}»: ${correct}/${total} (${pct}%). Продолжайте — результат засчитается при 70%+.`
      : `Game "${name}": ${correct}/${total} (${pct}%). Keep going — 70%+ counts towards the tracker.`;

  db.prepare(
    `INSERT INTO level_progress
      (updated_at, current_hsk, overall_progress, reading_score, listening_score, grammar_score, vocabulary_score, writing_score, tutor_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    new Date().toISOString(),
    latest.currentHsk,
    latest.overallProgress,
    latest.readingScore,
    latest.listeningScore,
    latest.grammarScore,
    nextScore,
    latest.writingScore,
    note
  );

  res.status(201).json({ applied, vocabularyScore: nextScore });
});

app.get('/api/state', (_req, res) => {
  const current = getCurrentTask(db);
  if (!current) {
    res.json({
      currentTask: null,
      currentSubmission: null,
      currentItems: [],
      isAllCaughtUp: false,
      latestProgress: getLatestProgress(db),
      calendarMarks: getCalendarMarks(db),
    });
    return;
  }
  const submission = getSubmissionForTask(db, current.task.id);
  const items = submission ? getItemsForSubmission(db, submission.id) : [];
  res.json({
    currentTask: submission ? current.task : sanitizeTask(current.task),
    currentSubmission: submission,
    currentItems: items,
    isAllCaughtUp: current.isAllCaughtUp,
    latestProgress: getLatestProgress(db),
    calendarMarks: getCalendarMarks(db),
  });
});

app.get('/api/tasks/:id', (req, res) => {
  const task = getTaskById(db, req.params.id);
  if (!task) {
    res.status(404).json({ error: `Task "${req.params.id}" not found` });
    return;
  }
  const submission = getSubmissionForTask(db, task.id);
  const items = submission ? getItemsForSubmission(db, submission.id) : [];
  res.json({
    task: submission ? task : sanitizeTask(task),
    submission,
    items,
  });
});

app.post('/api/tasks/:id/submit', (req, res) => {
  const task = getTaskById(db, req.params.id);
  if (!task) {
    res.status(404).json({ error: `Task "${req.params.id}" not found` });
    return;
  }

  const existing = getSubmissionForTask(db, task.id);
  if (existing) {
    res.status(409).json({ error: 'This task has already been submitted and cannot be retaken.' });
    return;
  }

  const body = req.body as Partial<SubmitRequest>;
  const answers = (body.answers ?? {}) as Record<string, unknown>;
  const durationSeconds = Number.isFinite(body.durationSeconds) ? Math.max(0, Math.round(body.durationSeconds as number)) : 0;
  const localDate =
    typeof body.localDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.localDate)
      ? body.localDate
      : new Date().toLocaleDateString('en-CA');

  const questions = allQuestions(task);
  const graded = questions.map((q) => ({ q, result: gradeQuestion(q, answers[q.id]) }));

  const objective = graded.filter((g) => g.q.kind !== 'short_writing');
  const correctCount = objective.filter((g) => g.result.status === 'correct').length;
  const objectiveTotal = objective.length;
  const scorePercent = objectiveTotal > 0 ? Math.round((correctCount / objectiveTotal) * 100) : 0;
  const completedAt = new Date().toISOString();

  let submissionId: number;
  db.exec('BEGIN');
  try {
    const info = db
      .prepare(
        `INSERT INTO submissions (task_id, completed_at, completed_date, duration_seconds, correct_count, objective_total, score_percent)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(task.id, completedAt, localDate, durationSeconds, correctCount, objectiveTotal, scorePercent);
    submissionId = Number(info.lastInsertRowid);

    const insertItem = db.prepare(
      `INSERT INTO submission_items (submission_id, question_id, skill_tag, kind, user_answer_json, expected_answer_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const { q, result } of graded) {
      insertItem.run(
        submissionId,
        q.id,
        q.skillTag,
        q.kind,
        JSON.stringify(result.userAnswer),
        result.expectedAnswer === null ? null : JSON.stringify(result.expectedAnswer),
        result.status
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const submission: Submission = rowToSubmission(
    db.prepare('SELECT * FROM submissions WHERE id = ?').get(submissionId) as never
  );
  const items: SubmissionItem[] = (
    db.prepare('SELECT * FROM submission_items WHERE submission_id = ? ORDER BY id ASC').all(submissionId) as never[]
  ).map(rowToItem);

  res.status(201).json({
    task,
    submission,
    items,
    calendarMarks: getCalendarMarks(db),
  });
});

// ---------- notes ----------

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR } from './db.ts';

const UPLOADS_DIR = path.join(DATA_DIR, 'uploads', 'audio');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface NoteRow {
  id: string;
  title: string;
  text_preview: string;
  doc_json: string;
  updated_at: string;
}

function rowToNote(r: NoteRow): { id: string; title: string; textPreview: string; blocks: unknown[]; updatedAt: string } {
  return {
    id: r.id,
    title: r.title,
    textPreview: r.text_preview,
    blocks: JSON.parse(r.doc_json) as unknown[],
    updatedAt: r.updated_at,
  };
}

app.get('/api/notes', (_req, res) => {
  const rows = db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all() as unknown as NoteRow[];
  res.json({
    notes: rows.map((r) => ({ id: r.id, title: r.title, textPreview: r.text_preview, updatedAt: r.updated_at })),
  });
});

app.get('/api/notes/:id', (req, res) => {
  const row = db.prepare("SELECT * FROM notes WHERE id = ?").get(req.params.id) as unknown as NoteRow | undefined;
  if (!row) {
    res.status(404).json({ error: 'Note not found.' });
    return;
  }
  res.json({ note: rowToNote(row) });
});

app.post('/api/notes', (req, res) => {
  const body = req.body as { title?: string; blocks?: unknown[]; textPreview?: string };
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare('INSERT INTO notes (id, title, text_preview, doc_json, updated_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    (body.title ?? '').trim() || 'Untitled',
    (body.textPreview ?? '').slice(0, 200),
    JSON.stringify(body.blocks ?? []),
    now
  );
  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as unknown as NoteRow;
  res.status(201).json({ note: rowToNote(row) });
});

app.put('/api/notes/:id', (req, res) => {
  const row = db.prepare('SELECT id FROM notes WHERE id = ?').get(req.params.id) as { id: string } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Note not found.' });
    return;
  }
  const body = req.body as { title?: string; blocks?: unknown[]; textPreview?: string };
  db.prepare('UPDATE notes SET title = ?, text_preview = ?, doc_json = ?, updated_at = ? WHERE id = ?').run(
    (body.title ?? '').trim() || 'Untitled',
    (body.textPreview ?? '').slice(0, 200),
    JSON.stringify(body.blocks ?? []),
    new Date().toISOString(),
    req.params.id
  );
  const updated = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id) as unknown as NoteRow;
  res.json({ note: rowToNote(updated) });
});

app.delete('/api/notes/:id', (req, res) => {
  db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

app.post('/api/notes/audio', (req, res) => {
  const buf = req.body as Buffer;
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    res.status(400).json({ error: 'Empty audio upload.' });
    return;
  }
  const name = `${crypto.randomUUID()}.audio`;
  fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
  res.status(201).json({ url: `/api/audio/${name}` });
});

app.get('/api/audio/:name', (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(UPLOADS_DIR, name);
  if (!fs.existsSync(file)) {
    res.status(404).json({ error: 'Audio not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(file);
});

// Media uploads (images/videos/audio) keep their real type so images render as images.
const MEDIA_DIR = path.join(DATA_DIR, 'uploads', 'media');
fs.mkdirSync(MEDIA_DIR, { recursive: true });

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
  'audio/aac': '.aac',
};

app.post('/api/notes/media', (req, res) => {
  const buf = req.body as Buffer;
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    res.status(400).json({ error: 'Empty media upload.' });
    return;
  }
  const type = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  const name = `${crypto.randomUUID()}${MIME_EXT[type] ?? '.bin'}`;
  fs.writeFileSync(path.join(MEDIA_DIR, name), buf);
  res.status(201).json({ url: `/api/media/${name}` });
});

app.get('/api/media/:name', (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(MEDIA_DIR, name);
  if (!fs.existsSync(file)) {
    res.status(404).json({ error: 'Media not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(file);
});

// ---------- canvas (single shared whiteboard document) ----------

app.get('/api/canvas', (_req, res) => {
  const row = db.prepare('SELECT doc_json FROM canvas_doc WHERE id = 1').get() as { doc_json: string } | undefined;
  res.json({ doc: row ? (JSON.parse(row.doc_json) as unknown) : null });
});

app.put('/api/canvas', (req, res) => {
  const body = req.body as { doc?: unknown };
  if (body.doc === undefined) {
    res.status(400).json({ error: 'doc is required.' });
    return;
  }
  db.prepare(
    `INSERT INTO canvas_doc (id, doc_json, updated_at) VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET doc_json = excluded.doc_json, updated_at = excluded.updated_at`
  ).run(JSON.stringify(body.doc), new Date().toISOString());
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`Chinese Daily API listening on http://localhost:${PORT}`);
});
