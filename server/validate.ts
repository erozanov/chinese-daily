import type { Task, TaskSection, Question } from '../shared/types.ts';

const QUESTION_KINDS = new Set(['multiple_choice', 'fill_blank', 'sentence_order', 'short_writing']);
const SECTION_TYPES = new Set(['warmup', 'listening', 'reading', 'grammar', 'writing']);
const SKILL_TAGS = new Set(['reading', 'listening', 'grammar', 'vocabulary', 'writing']);

function fail(file: string, msg: string): never {
  throw new Error(`[${file}] ${msg}`);
}

export function validateTask(raw: unknown, file: string): Task {
  if (typeof raw !== 'object' || raw === null) fail(file, 'Task must be a JSON object');
  const t = raw as Record<string, unknown>;

  for (const key of ['id', 'title', 'subtitle', 'targetHsk', 'createdAt']) {
    if (typeof t[key] !== 'string' || (t[key] as string).length === 0) fail(file, `Missing or invalid string field "${key}"`);
  }
  if (typeof t.sequence !== 'number' || !Number.isInteger(t.sequence) || t.sequence < 1) fail(file, '"sequence" must be a positive integer');
  if (typeof t.estimatedMinutes !== 'number') fail(file, '"estimatedMinutes" must be a number');
  if (!Array.isArray(t.focusTopics) || t.focusTopics.some((x) => typeof x !== 'string')) fail(file, '"focusTopics" must be a string array');
  if (t.vocabulary !== undefined) {
    if (!Array.isArray(t.vocabulary)) fail(file, '"vocabulary" must be an array of {zh, pinyin, ru?/en?}');
    for (const [i, v] of t.vocabulary.entries()) {
      const item = v as Record<string, unknown>;
      if (typeof item.zh !== 'string' || typeof item.pinyin !== 'string') {
        fail(file, `vocabulary[${i}] needs string fields zh, pinyin (plus ru and/or en)`);
      }
      if (typeof item.ru !== 'string' && typeof item.en !== 'string') {
        fail(file, `vocabulary[${i}] needs at least one gloss: ru or en`);
      }
    }
  }
  if (!Array.isArray(t.sections) || t.sections.length === 0) fail(file, '"sections" must be a non-empty array');

  const questionIds = new Set<string>();
  for (const sec of t.sections as unknown[]) {
    validateSection(sec, file, questionIds);
  }
  return t as unknown as Task;
}

function validateSection(raw: unknown, file: string, questionIds: Set<string>): void {
  if (typeof raw !== 'object' || raw === null) fail(file, 'Section must be an object');
  const s = raw as Record<string, unknown>;
  if (typeof s.id !== 'string') fail(file, 'Section missing "id"');
  if (typeof s.type !== 'string' || !SECTION_TYPES.has(s.type)) fail(file, `Section "${s.id}": invalid type "${String(s.type)}"`);
  if (typeof s.title !== 'string') fail(file, `Section "${s.id}": missing "title"`);
  if (typeof s.estimatedMinutes !== 'number') fail(file, `Section "${s.id}": missing "estimatedMinutes"`);
  if (typeof s.instructions !== 'string') fail(file, `Section "${s.id}": missing "instructions"`);

  if (s.type === 'listening') {
    const m = s.media as Record<string, unknown> | null;
    if (!m || typeof m.transcript !== 'string' || m.transcript.length === 0) fail(file, `Section "${s.id}": listening section requires media.transcript`);
    if (typeof m.lang !== 'string') fail(file, `Section "${s.id}": media.lang is required`);
  }
  if (s.type === 'reading') {
    const p = s.readingPassage as Record<string, unknown> | null;
    if (!p || !Array.isArray(p.paragraphs) || p.paragraphs.length === 0) fail(file, `Section "${s.id}": reading section requires readingPassage.paragraphs`);
    if (p.glossary !== undefined && !Array.isArray(p.glossary)) fail(file, `Section "${s.id}": readingPassage.glossary must be an array`);
  }
  if (!Array.isArray(s.questions) || s.questions.length === 0) fail(file, `Section "${s.id}": "questions" must be a non-empty array`);
  if (s.keyPhrases !== undefined) {
    if (!Array.isArray(s.keyPhrases)) fail(file, `Section "${s.id}": keyPhrases must be an array of {zh, ru}`);
    for (const [i, p] of s.keyPhrases.entries()) {
      const phrase = p as Record<string, unknown>;
      if (typeof phrase.zh !== 'string' || typeof phrase.ru !== 'string') {
        fail(file, `Section "${s.id}": keyPhrases[${i}] needs string fields zh, ru`);
      }
    }
  }
  for (const q of s.questions as unknown[]) {
    validateQuestion(q, file, s.id as string, questionIds);
  }
}

function validateQuestion(raw: unknown, file: string, sectionId: string, questionIds: Set<string>): void {
  if (typeof raw !== 'object' || raw === null) fail(file, `Section "${sectionId}": question must be an object`);
  const q = raw as Record<string, unknown>;
  const where = `Section "${sectionId}", question "${String(q.id)}"`;
  if (typeof q.id !== 'string' || q.id.length === 0) fail(file, `Section "${sectionId}": question missing "id"`);
  if (questionIds.has(q.id as string)) fail(file, `Duplicate question id "${String(q.id)}"`);
  questionIds.add(q.id as string);
  if (typeof q.kind !== 'string' || !QUESTION_KINDS.has(q.kind)) fail(file, `${where}: invalid kind "${String(q.kind)}"`);
  if (typeof q.skillTag !== 'string' || !SKILL_TAGS.has(q.skillTag)) fail(file, `${where}: invalid skillTag "${String(q.skillTag)}"`);
  if (typeof q.prompt !== 'string' || q.prompt.length === 0) fail(file, `${where}: missing "prompt"`);
  if (typeof q.explanation !== 'string' || q.explanation.length === 0) fail(file, `${where}: missing "explanation"`);

  switch (q.kind as string) {
    case 'multiple_choice': {
      if (!Array.isArray(q.options) || q.options.length < 2) fail(file, `${where}: multiple_choice needs at least 2 options`);
      const ids = new Set((q.options as { id?: unknown }[]).map((o) => o.id));
      if (typeof q.correctOptionId !== 'string' || !ids.has(q.correctOptionId)) fail(file, `${where}: correctOptionId must match one of the option ids`);
      break;
    }
    case 'fill_blank': {
      if (typeof q.sentenceTemplate !== 'string' || !q.sentenceTemplate.includes('___')) fail(file, `${where}: fill_blank sentenceTemplate must contain ___`);
      if (!Array.isArray(q.acceptedAnswers) || q.acceptedAnswers.length === 0 || q.acceptedAnswers.some((a) => typeof a !== 'string')) {
        fail(file, `${where}: fill_blank needs a non-empty acceptedAnswers string array`);
      }
      if (q.answerMode !== undefined && q.answerMode !== 'characters' && q.answerMode !== 'pinyin') fail(file, `${where}: answerMode must be "characters" or "pinyin"`);
      break;
    }
    case 'sentence_order': {
      if (!Array.isArray(q.tokens) || q.tokens.length === 0) fail(file, `${where}: sentence_order needs tokens`);
      if (!Array.isArray(q.acceptedSentences) || q.acceptedSentences.length === 0) fail(file, `${where}: sentence_order needs acceptedSentences`);
      break;
    }
    case 'short_writing': {
      if (typeof q.modelAnswer !== 'string' || q.modelAnswer.length === 0) fail(file, `${where}: short_writing needs a modelAnswer`);
      if (!Array.isArray(q.selfCheckCriteria) || q.selfCheckCriteria.length === 0) fail(file, `${where}: short_writing needs selfCheckCriteria`);
      break;
    }
  }
}

export function allQuestions(task: Task): Question[] {
  return task.sections.flatMap((s: TaskSection) => s.questions);
}
