// Shared types for Chinese Daily — used by both the Express server and the React client.

export type SkillTag = 'reading' | 'listening' | 'grammar' | 'vocabulary' | 'writing';
export type QuestionKind = 'multiple_choice' | 'fill_blank' | 'sentence_order' | 'short_writing';
export type SectionType = 'warmup' | 'listening' | 'reading' | 'grammar' | 'writing';
export type AnswerMode = 'characters' | 'pinyin';
export type ItemStatus = 'correct' | 'incorrect' | 'tone_error' | 'submitted_for_review';

export interface MediaObject {
  lang: string;
  rateDefault: number;
  rateSlow: number;
  transcript: string;
  transcriptEn?: string;
  transcriptRu?: string;
  speakerNotes?: string;
}

export interface GlossaryTerm {
  term: string;
  pinyin: string;
  meaning: string;
  meaningRu?: string;
}

export interface ReadingPassage {
  title: string;
  paragraphs: string[];
  glossary: GlossaryTerm[];
}

/** Daily vocabulary card (traditional chars + authored pinyin + gloss). */
export interface VocabItem {
  zh: string;
  pinyin: string;
  ru?: string;
  en?: string;
}

/** Teach-first phrase with localized gloss; pinyin auto-generated, TTS on click. */
export interface KeyPhrase {
  zh: string;
  ru?: string;
  en?: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  en?: string;
  ru?: string;
}

export interface Question {
  id: string;
  kind: QuestionKind;
  skillTag: SkillTag;
  prompt: string;
  promptEn?: string;
  promptRu?: string;
  explanation: string;
  explanationEn?: string;
  // multiple_choice
  options?: QuestionOption[];
  correctOptionId?: string;
  // fill_blank
  sentenceTemplate?: string;
  sentenceEn?: string;
  sentenceRu?: string;
  hint?: string;
  hintEn?: string;
  hintRu?: string;
  answerMode?: AnswerMode;
  acceptedAnswers?: string[];
  strictTones?: boolean;
  // sentence_order
  tokens?: string[];
  correctOrder?: string[];
  acceptedSentences?: string[];
  // short_writing
  minChars?: number;
  suggestedMaxChars?: number;
  modelAnswer?: string;
  selfCheckCriteria?: string[];
}

export interface TaskSection {
  id: string;
  type: SectionType;
  title: string;
  titleEn?: string;
  estimatedMinutes: number;
  instructions: string;
  instructionsEn?: string;
  keyPhrases?: KeyPhrase[];
  media: MediaObject | null;
  readingPassage: ReadingPassage | null;
  questions: Question[];
}

export interface Task {
  id: string;
  sequence: number;
  title: string;
  subtitle: string;
  subtitleEn?: string;
  targetHsk: string;
  estimatedMinutes: number;
  focusTopics: string[];
  createdAt: string;
  vocabulary?: VocabItem[];
  sections: TaskSection[];
}

export interface Submission {
  id: number;
  taskId: string;
  completedAt: string;
  completedDate: string;
  durationSeconds: number;
  correctCount: number;
  objectiveTotal: number;
  scorePercent: number;
  tutorFeedback: string | null;
}

export interface SubmissionItem {
  id: number;
  submissionId: number;
  questionId: string;
  skillTag: SkillTag;
  kind: QuestionKind;
  userAnswer: unknown;
  expectedAnswer: unknown;
  status: ItemStatus;
  tutorNote: string | null;
}

export interface LevelProgress {
  id: number;
  updatedAt: string;
  currentHsk: string;
  overallProgress: number;
  readingScore: number;
  listeningScore: number;
  grammarScore: number;
  vocabularyScore: number;
  writingScore: number;
  tutorNote: string;
}

export interface CalendarMark {
  date: string;
  taskId: string;
  taskTitle: string;
  scorePercent: number;
}

export interface VocabWord {
  id: number;
  zh: string;
  pinyin: string;
  ru: string | null;
  en: string | null;
  exampleZh: string | null;
  exampleRu: string | null;
  exampleEn: string | null;
  source: string; // 'seed' | task id | 'custom'
  createdAt: string;
}

export interface AddWordRequest {
  zh: string;
  pinyin: string;
  ru?: string;
  en?: string;
  exampleZh?: string;
  exampleRu?: string;
  exampleEn?: string;
}

export interface TaskStateResponse {
  currentTask: Task | null;
  currentSubmission: Submission | null;
  currentItems: SubmissionItem[];
  isAllCaughtUp: boolean;
  latestProgress: LevelProgress | null;
  calendarMarks: CalendarMark[];
}

export interface TaskDetailResponse {
  task: Task;
  submission: Submission | null;
  items: SubmissionItem[];
}

export interface SubmitRequest {
  answers: Record<string, unknown>;
  durationSeconds: number;
  localDate: string;
}

export interface SubmitResponse {
  task: Task;
  submission: Submission;
  items: SubmissionItem[];
  calendarMarks: CalendarMark[];
}
