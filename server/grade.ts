import type { Question, ItemStatus } from '../shared/types.ts';

export interface GradedResult {
  status: ItemStatus;
  userAnswer: unknown;
  expectedAnswer: unknown;
}

/** Trim and collapse repeated internal whitespace. */
export function normalizeText(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

const TONE_MARKS: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü',
};

/**
 * Reduce pinyin to bare syllables for tone-error detection:
 * strips tone marks, tone numbers (1-5) and apostrophes, lowercases, drops spaces.
 */
export function stripTones(s: string): string {
  let out = s.toLowerCase();
  for (const [marked, base] of Object.entries(TONE_MARKS)) {
    out = out.split(marked).join(base);
  }
  out = out.replace(/[vɄ]/g, 'ü');
  out = out.replace(/[1-5]/g, '');
  out = out.replace(/['’\s]/g, '');
  return out;
}

function normalizePinyin(s: string): string {
  return normalizeText(s).toLowerCase();
}

export function gradeQuestion(q: Question, userAnswer: unknown): GradedResult {
  switch (q.kind) {
    case 'multiple_choice': {
      const answer = typeof userAnswer === 'string' ? userAnswer : '';
      return {
        status: answer === q.correctOptionId ? 'correct' : 'incorrect',
        userAnswer: answer,
        expectedAnswer: q.correctOptionId,
      };
    }

    case 'fill_blank': {
      const raw = typeof userAnswer === 'string' ? userAnswer : '';
      const answer = normalizeText(raw);
      const accepted = (q.acceptedAnswers ?? []).map(normalizeText);
      const mode = q.answerMode ?? 'characters';

      if (mode === 'characters') {
        return {
          status: accepted.includes(answer) ? 'correct' : 'incorrect',
          userAnswer: answer,
          expectedAnswer: accepted,
        };
      }

      // pinyin mode — case-insensitive comparison
      const norm = normalizePinyin(answer);
      const exact = accepted.some((a) => normalizePinyin(a) === norm);
      if (exact) {
        return { status: 'correct', userAnswer: answer, expectedAnswer: accepted };
      }
      if (q.strictTones !== false && answer.length > 0) {
        const bare = stripTones(answer);
        const toneOnly = accepted.some((a) => stripTones(a) === bare);
        if (toneOnly) {
          return { status: 'tone_error', userAnswer: answer, expectedAnswer: accepted };
        }
      }
      return { status: 'incorrect', userAnswer: answer, expectedAnswer: accepted };
    }

    case 'sentence_order': {
      const tokens = Array.isArray(userAnswer) ? userAnswer.filter((t): t is string => typeof t === 'string') : [];
      const joined = tokens.join('');
      const accepted = q.acceptedSentences ?? [];
      return {
        status: accepted.includes(joined) ? 'correct' : 'incorrect',
        userAnswer: tokens,
        expectedAnswer: accepted,
      };
    }

    case 'short_writing': {
      const answer = typeof userAnswer === 'string' ? userAnswer.trim() : '';
      return {
        status: 'submitted_for_review',
        userAnswer: answer,
        expectedAnswer: null,
      };
    }
  }
}
