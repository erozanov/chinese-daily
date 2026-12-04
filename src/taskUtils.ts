import type { Task, Question, TaskSection } from '../shared/types.ts';

/** Flattens all questions of a task in section order. */
export function allQuestions(task: Task): Question[] {
  return task.sections.flatMap((s: TaskSection) => s.questions);
}
