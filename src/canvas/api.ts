// Canvas persistence: server (SQLite) locally, localStorage in demo mode.
import { DEMO } from '../notes/mode.ts';
import { ApiError } from '../api.ts';

const LS_KEY = 'demo:canvas';

export async function loadCanvasDoc(): Promise<unknown | null> {
  if (DEMO) {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  }
  const res = await fetch('/api/canvas');
  if (!res.ok) throw new ApiError(res.status, 'Failed to load the canvas.');
  const body = (await res.json()) as { doc: unknown | null };
  return body.doc;
}

export async function saveCanvasDoc(doc: unknown): Promise<void> {
  if (DEMO) {
    localStorage.setItem(LS_KEY, JSON.stringify(doc));
    return;
  }
  const res = await fetch('/api/canvas', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doc }),
  });
  if (!res.ok) throw new ApiError(res.status, 'Failed to save the canvas.');
}
