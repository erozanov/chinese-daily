import type { TaskStateResponse, TaskDetailResponse, SubmitRequest, SubmitResponse, VocabWord, AddWordRequest } from '../shared/types.ts';
import {
  demoFetchState,
  demoFetchTask,
  demoSubmitTask,
  demoFetchVocabulary,
  demoAddWord,
  demoDeleteWord,
  demoPostGameResult,
} from './demo/local.ts';

/** Static-demo mode (GitHub Pages): all data lives in the browser, no server. */
const DEMO = import.meta.env.VITE_DEMO === '1';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep default message
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export function fetchState(): Promise<TaskStateResponse> {
  if (DEMO) return Promise.resolve(demoFetchState());
  return request<TaskStateResponse>('/api/state');
}

export function fetchTask(id: string): Promise<TaskDetailResponse> {
  if (DEMO) return Promise.resolve(demoFetchTask(id));
  return request<TaskDetailResponse>(`/api/tasks/${encodeURIComponent(id)}`);
}

export function submitTask(id: string, body: SubmitRequest): Promise<SubmitResponse> {
  if (DEMO) {
    try {
      return Promise.resolve(demoSubmitTask(id, body));
    } catch (err) {
      const status = (err as { status?: number }).status ?? 500;
      return Promise.reject(new ApiError(status, (err as Error).message));
    }
  }
  return request<SubmitResponse>(`/api/tasks/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA');
}

export async function fetchVocabulary(): Promise<VocabWord[]> {
  if (DEMO) return demoFetchVocabulary();
  const res = await request<{ words: VocabWord[] }>('/api/vocabulary');
  return res.words;
}

export function addWord(body: AddWordRequest): Promise<{ word: VocabWord }> {
  if (DEMO) {
    try {
      return Promise.resolve(demoAddWord(body));
    } catch (err) {
      const status = (err as { status?: number }).status ?? 500;
      return Promise.reject(new ApiError(status, (err as Error).message));
    }
  }
  return request<{ word: VocabWord }>('/api/vocabulary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function deleteWord(id: number): Promise<void> {
  if (DEMO) {
    demoDeleteWord(id);
    return;
  }
  const res = await fetch(`/api/vocabulary/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep default
    }
    throw new ApiError(res.status, message);
  }
}

export function postGameResult(game: string, correct: number, total: number, lang: 'en' | 'ru'): Promise<{ applied: boolean; vocabularyScore: number | null }> {
  if (DEMO) return Promise.resolve(demoPostGameResult(game, correct, total, lang));
  return request('/api/games/result', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game, correct, total, lang }),
  });
}
