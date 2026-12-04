import { openDb } from './db.ts';
import {
  getCurrentTask,
  getSubmissionForTask,
  getLatestProgress,
  rowToItem,
} from './repo.ts';

/**
 * Prints a concise CLI summary of the learner state so the AI tutor can
 * quickly decide on the next task. Usage: npm run tutor:status
 */
function main(): void {
  const db = openDb();

  const counts = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM tasks) AS tasks,
         (SELECT COUNT(*) FROM submissions) AS submissions`
    )
    .get() as { tasks: number; submissions: number };

  console.log('=== Chinese Daily · Tutor Status ===');
  console.log(`Tasks in DB: ${counts.tasks} · Completed: ${counts.submissions}`);

  const current = getCurrentTask(db);
  if (!current) {
    console.log('\nNo tasks found. Run `npm run db:sync` after adding data/tasks/*.json.');
    return;
  }

  const sub = getSubmissionForTask(db, current.task.id);
  console.log(`\nCurrent task: ${current.task.id} — 《${current.task.title}》 (target ${current.task.targetHsk})`);
  if (sub) {
    console.log(`Status: COMPLETED on ${sub.completedDate} · Score ${sub.correctCount}/${sub.objectiveTotal} (${sub.scorePercent}%) · ${sub.durationSeconds}s`);
  } else {
    console.log('Status: ACTIVE — waiting for the learner to complete it. Do NOT generate a new task yet.');
  }

  const latestSub = db
    .prepare('SELECT * FROM submissions ORDER BY completed_at DESC LIMIT 1')
    .get() as { id: number; task_id: string; score_percent: number; correct_count: number; objective_total: number; completed_date: string } | undefined;
  if (latestSub) {
    console.log(`\nLatest submission: ${latestSub.task_id} on ${latestSub.completed_date} — ${latestSub.correct_count}/${latestSub.objective_total} (${latestSub.score_percent}%)`);
  }

  const mistakes = db
    .prepare(
      `SELECT si.* FROM submission_items si
       WHERE si.status IN ('incorrect', 'tone_error')
       ORDER BY si.id DESC LIMIT 15`
    )
    .all() as never[];
  console.log(`\nRecent mistakes (${mistakes.length} shown, max 15):`);
  if (mistakes.length === 0) {
    console.log('  (none yet)');
  } else {
    for (const row of mistakes.map(rowToItem)) {
      const user = typeof row.userAnswer === 'string' ? row.userAnswer : JSON.stringify(row.userAnswer);
      const expected = JSON.stringify(row.expectedAnswer);
      console.log(`  [${row.status}] ${row.questionId} (${row.skillTag}/${row.kind}): answered ${JSON.stringify(user)} — expected ${expected}`);
    }
  }

  const unreviewed = db
    .prepare(
      `SELECT si.* FROM submission_items si
       WHERE si.kind = 'short_writing' AND si.tutor_note IS NULL
       ORDER BY si.id DESC`
    )
    .all() as never[];
  console.log(`\nUnreviewed short_writing answers: ${unreviewed.length}`);
  for (const row of unreviewed.map(rowToItem)) {
    const text = typeof row.userAnswer === 'string' ? row.userAnswer : '';
    console.log(`  ${row.questionId} (submission #${row.submissionId}): ${text.slice(0, 120)}${text.length > 120 ? '…' : ''}`);
  }

  const progress = getLatestProgress(db);
  if (progress) {
    console.log(`\nLevel progress (updated ${progress.updatedAt.slice(0, 10)}):`);
    console.log(`  ${progress.currentHsk} · overall ${progress.overallProgress}%`);
    console.log(
      `  reading ${progress.readingScore} · listening ${progress.listeningScore} · grammar ${progress.grammarScore} · vocabulary ${progress.vocabularyScore} · writing ${progress.writingScore}`
    );
    console.log(`  note: ${progress.tutorNote}`);
  }

  const calendar = db
    .prepare('SELECT completed_date, COUNT(*) AS n FROM submissions GROUP BY completed_date ORDER BY completed_date DESC LIMIT 7')
    .all() as { completed_date: string; n: number }[];
  console.log(`\nRecent completion days: ${calendar.map((c) => `${c.completed_date} (${c.n})`).join(', ') || '(none)'}`);
}

main();
