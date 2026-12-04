import type { SubmissionItem, Question } from '../shared/types.ts';

export function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Counts non-whitespace characters (Chinese length targets are measured in characters). */
export function countChars(text: string): number {
  return text.replace(/\s+/g, '').length;
}

export function itemsByQuestion(items: SubmissionItem[]): Map<string, SubmissionItem> {
  const map = new Map<string, SubmissionItem>();
  for (const item of items) map.set(item.questionId, item);
  return map;
}

export interface SkillBreakdown {
  skill: string;
  correct: number;
  total: number;
}

export function skillBreakdown(questions: Question[], items: SubmissionItem[]): SkillBreakdown[] {
  const byQuestion = itemsByQuestion(items);
  const order = ['vocabulary', 'listening', 'reading', 'grammar', 'writing'];
  const acc = new Map<string, { correct: number; total: number }>();
  for (const q of questions) {
    const item = byQuestion.get(q.id);
    if (!item) continue;
    const entry = acc.get(q.skillTag) ?? { correct: 0, total: 0 };
    if (q.kind !== 'short_writing') {
      entry.total += 1;
      if (item.status === 'correct') entry.correct += 1;
    } else {
      entry.total += 0; // writing is review-only
    }
    acc.set(q.skillTag, entry);
  }
  return order
    .filter((s) => acc.has(s))
    .map((s) => ({ skill: s, correct: acc.get(s)!.correct, total: acc.get(s)!.total }));
}

export function isAnswered(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export const HSK_LEVELS = ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'];

/** Splits Chinese text into sentences, keeping the ending punctuation. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？!?；;])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
