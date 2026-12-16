// Notes client API — delegates to the Express server or the demo backend.
import { ApiError } from '../api.ts';
import { DEMO } from './mode.ts';
import { demoListNotes, demoGetNote, demoSaveNote, demoDeleteNote, type DemoNote } from '../demo/notes.ts';
import { idbPut, idbGet } from '../demo/idb.ts';

export interface NoteSummary {
  id: string;
  title: string;
  textPreview: string;
  updatedAt: string;
}

export interface Note extends NoteSummary {
  blocks: unknown[];
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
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
  return (await res.json()) as T;
}

function toSummary(n: DemoNote): NoteSummary {
  return { id: n.id, title: n.title, textPreview: n.textPreview, updatedAt: n.updatedAt };
}

export async function fetchNotes(): Promise<NoteSummary[]> {
  if (DEMO) return demoListNotes().map(toSummary);
  const res = await request<{ notes: NoteSummary[] }>('/api/notes');
  return res.notes;
}

export async function fetchNote(id: string): Promise<Note> {
  if (DEMO) {
    const n = demoGetNote(id);
    if (!n) throw new ApiError(404, 'Note not found.');
    return { ...toSummary(n), blocks: n.blocks };
  }
  const res = await request<{ note: Note }>(`/api/notes/${encodeURIComponent(id)}`);
  return res.note;
}

export async function saveNote(input: { id?: string; title: string; blocks: unknown[]; textPreview: string }): Promise<Note> {
  if (DEMO) {
    const n = demoSaveNote(input);
    return { ...toSummary(n), blocks: n.blocks };
  }
  if (input.id) {
    const res = await request<{ note: Note }>(`/api/notes/${encodeURIComponent(input.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return res.note;
  }
  const res = await request<{ note: Note }>('/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return res.note;
}

export async function deleteNote(id: string): Promise<void> {
  if (DEMO) {
    demoDeleteNote(id);
    return;
  }
  const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new ApiError(res.status, 'Failed to delete the note.');
}

/** Uploads a media blob (audio/image/video); returns a persistent URL for a block. */
export async function uploadFile(blob: Blob): Promise<string> {
  if (DEMO) {
    const key = `a-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await idbPut(key, blob);
    return `idb://${key}`;
  }
  const res = await fetch('/api/notes/audio', { method: 'POST', body: blob });
  if (!res.ok) throw new ApiError(res.status, 'Failed to upload the file.');
  const body = (await res.json()) as { url: string };
  return body.url;
}

export const uploadAudio = uploadFile;

/** Resolves an audio URL for playback (demo idb:// URLs become object URLs). */
export async function resolveAudioUrl(url: string): Promise<string> {
  if (url.startsWith('idb://')) {
    const blob = await idbGet(url.slice('idb://'.length));
    return blob ? URL.createObjectURL(blob) : '';
  }
  return url;
}
