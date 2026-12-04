import fs from 'node:fs';
import path from 'node:path';
import { openDb, TASKS_DIR, DATA_DIR } from './db.ts';
import { validateTask } from './validate.ts';
import type { Task } from '../shared/types.ts';

interface SeedWord {
  zh: string;
  pinyin: string;
  ru: string;
  en?: string;
  exampleZh?: string;
  exampleRu?: string;
  exampleEn?: string;
}

/**
 * Validates every data/tasks/*.json file and upserts it into SQLite.
 * Non-destructive: never touches submissions or level_progress history.
 */
export function syncTasks(): { synced: string[]; words: number } {
  const db = openDb();
  const synced: string[] = [];

  if (!fs.existsSync(TASKS_DIR)) {
    console.log(`No tasks directory at ${TASKS_DIR}`);
    return { synced, words: 0 };
  }

  const files = fs
    .readdirSync(TASKS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const upsert = db.prepare(`
    INSERT INTO tasks (id, sequence, title, subtitle, target_hsk, estimated_minutes, focus_topics_json, payload_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sequence = excluded.sequence,
      title = excluded.title,
      subtitle = excluded.subtitle,
      target_hsk = excluded.target_hsk,
      estimated_minutes = excluded.estimated_minutes,
      focus_topics_json = excluded.focus_topics_json,
      payload_json = excluded.payload_json,
      created_at = excluded.created_at
  `);

  const insertWord = db.prepare(
    `INSERT OR IGNORE INTO vocab_words (zh, pinyin, ru, en, example_zh, example_ru, example_en, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  let words = 0;
  const now = new Date().toISOString();

  for (const file of files) {
    const full = path.join(TASKS_DIR, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (err) {
      throw new Error(`[${file}] Invalid JSON: ${(err as Error).message}`);
    }
    const task: Task = validateTask(raw, file);
    upsert.run(
      task.id,
      task.sequence,
      task.title,
      task.subtitle,
      task.targetHsk,
      task.estimatedMinutes,
      JSON.stringify(task.focusTopics),
      JSON.stringify(task),
      task.createdAt
    );
    synced.push(task.id);
    // Pull the task's word cards into the shared dictionary (without touching existing entries)
    for (const v of task.vocabulary ?? []) {
      words += Number(insertWord.run(v.zh, v.pinyin, v.ru ?? '', v.en ?? null, null, null, null, task.id, now).changes);
    }
  }

  // Seed dictionary words from data/vocabulary.json (lesson vocabulary with examples).
  // On conflict only backfills missing fields — never overwrites existing data.
  const vocabFile = path.join(DATA_DIR, 'vocabulary.json');
  if (fs.existsSync(vocabFile)) {
    const upsertSeed = db.prepare(
      `INSERT INTO vocab_words (zh, pinyin, ru, en, example_zh, example_ru, example_en, source, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'seed', ?)
       ON CONFLICT(zh) DO UPDATE SET
         en = COALESCE(vocab_words.en, excluded.en),
         example_zh = COALESCE(vocab_words.example_zh, excluded.example_zh),
         example_ru = COALESCE(vocab_words.example_ru, excluded.example_ru),
         example_en = COALESCE(vocab_words.example_en, excluded.example_en)`
    );
    const seed = JSON.parse(fs.readFileSync(vocabFile, 'utf8')) as SeedWord[];
    for (const w of seed) {
      words += Number(
        upsertSeed.run(w.zh, w.pinyin, w.ru, w.en ?? null, w.exampleZh ?? null, w.exampleRu ?? null, w.exampleEn ?? null, now).changes
      );
    }
  }

  return { synced, words };
}

if (process.argv[1] && process.argv[1].endsWith('sync.ts')) {
  try {
    const { synced, words } = syncTasks();
    console.log(`✓ Synced ${synced.length} task(s) into data/chinese.db: ${synced.join(', ') || '(none)'}; dictionary +${words} new word(s)`);
  } catch (err) {
    console.error(`✗ Sync failed: ${(err as Error).message}`);
    process.exit(1);
  }
}
