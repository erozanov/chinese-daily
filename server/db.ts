import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const TASKS_DIR = path.join(DATA_DIR, 'tasks');
export const DB_PATH = path.join(DATA_DIR, 'chinese.db');

export function openDb(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  createTables(db);
  seedLevelProgress(db);
  return db;
}

function createTables(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      sequence INTEGER NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      target_hsk TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL DEFAULT 10,
      focus_topics_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id TEXT NOT NULL UNIQUE REFERENCES tasks(id),
      completed_at TEXT NOT NULL,
      completed_date TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL,
      objective_total INTEGER NOT NULL,
      score_percent INTEGER NOT NULL,
      tutor_feedback TEXT
    );

    CREATE TABLE IF NOT EXISTS submission_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER NOT NULL REFERENCES submissions(id),
      question_id TEXT NOT NULL,
      skill_tag TEXT NOT NULL,
      kind TEXT NOT NULL,
      user_answer_json TEXT NOT NULL,
      expected_answer_json TEXT,
      status TEXT NOT NULL,
      tutor_note TEXT,
      UNIQUE(submission_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS level_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      updated_at TEXT NOT NULL,
      current_hsk TEXT NOT NULL,
      overall_progress INTEGER NOT NULL,
      reading_score INTEGER NOT NULL,
      listening_score INTEGER NOT NULL,
      grammar_score INTEGER NOT NULL,
      vocabulary_score INTEGER NOT NULL,
      writing_score INTEGER NOT NULL,
      tutor_note TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vocab_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      zh TEXT NOT NULL UNIQUE,
      pinyin TEXT NOT NULL,
      ru TEXT NOT NULL,
      example_zh TEXT,
      example_ru TEXT,
      source TEXT NOT NULL DEFAULT 'custom',
      created_at TEXT NOT NULL
    );
  `);

  // Migrations for existing databases
  const vocabCols = db.prepare('PRAGMA table_info(vocab_words)').all() as { name: string }[];
  const colNames = new Set(vocabCols.map((c) => c.name));
  if (!colNames.has('en')) db.exec('ALTER TABLE vocab_words ADD COLUMN en TEXT');
  if (!colNames.has('example_en')) db.exec('ALTER TABLE vocab_words ADD COLUMN example_en TEXT');
  // ru may now be empty for EN-first custom words — allow NULLs going forward (SQLite can't alter, so new rows just store empty string)

  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      text_preview TEXT NOT NULL DEFAULT '',
      doc_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS canvas_doc (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      doc_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function seedLevelProgress(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS n FROM level_progress').get() as { n: number };
  if (row.n > 0) return;
  db.prepare(
    `INSERT INTO level_progress
      (updated_at, current_hsk, overall_progress, reading_score, listening_score, grammar_score, vocabulary_score, writing_score, tutor_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    new Date().toISOString(),
    'HSK1',
    10,
    12,
    12,
    10,
    15,
    10,
    'Welcome to Chinese Daily! This is your HSK1 baseline — it will be calibrated as you complete your first tasks. 加油！'
  );
}
