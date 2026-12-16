// Demo-mode notes: JSON in localStorage, audio blobs in IndexedDB.
export interface DemoNote {
  id: string;
  title: string;
  textPreview: string;
  blocks: unknown[];
  updatedAt: string;
}

function read<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem('demo:notes');
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(notes: DemoNote[]): void {
  localStorage.setItem('demo:notes', JSON.stringify(notes));
}

export function demoListNotes(): DemoNote[] {
  return read<DemoNote[]>([]);
}

export function demoGetNote(id: string): DemoNote | null {
  return demoListNotes().find((n) => n.id === id) ?? null;
}

export function demoSaveNote(input: { id?: string; title: string; blocks: unknown[]; textPreview: string }): DemoNote {
  const notes = demoListNotes();
  const now = new Date().toISOString();
  const existing = input.id ? notes.find((n) => n.id === input.id) : undefined;
  const note: DemoNote = {
    id: existing?.id ?? `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: input.title.trim() || 'Untitled',
    textPreview: input.textPreview.slice(0, 200),
    blocks: input.blocks,
    updatedAt: now,
  };
  write([note, ...notes.filter((n) => n.id !== note.id)]);
  return note;
}

export function demoDeleteNote(id: string): void {
  write(demoListNotes().filter((n) => n.id !== id));
}
