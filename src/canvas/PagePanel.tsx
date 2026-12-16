import { useEffect, useRef, useState } from 'react';
import { PageRecordType, type Editor, type TLPage } from 'tldraw';
import { useT } from '../i18n.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function PagePanel({ editor }: { editor: Editor }) {
  const t = useT();
  const [pages, setPages] = useState<TLPage[]>(() => editor.getPages());
  const [currentId, setCurrentId] = useState(() => editor.getCurrentPageId());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const refresh = () => {
      setPages(editor.getPages());
      setCurrentId(editor.getCurrentPageId());
    };
    refresh();
    const unsub = editor.store.listen(
      (entry: any) => {
        const added = Object.values(entry.changes.added);
        const removed = Object.values(entry.changes.removed);
        // `updated` values are [from, to] tuples — take the new record.
        const updated = Object.values(entry.changes.updated).map((pair: any) => (Array.isArray(pair) ? pair[1] : pair));
        if ([...added, ...updated, ...removed].some((rec: any) => rec && (rec.typeName === 'page' || rec.typeName === 'instance')))
          refresh();
      },
      { source: 'all' }
    );
    return unsub;
  }, [editor]);

  useEffect(() => {
    if (renamingId) inputRef.current?.select();
  }, [renamingId]);

  const addPage = () => {
    const id = PageRecordType.createId();
    editor.createPage({ id, name: `Page ${pages.length + 1}` });
    editor.setCurrentPage(id);
    editor.setCurrentTool('text');
  };

  const commitRename = () => {
    if (renamingId && draft.trim()) editor.renamePage(renamingId as any, draft.trim());
    setRenamingId(null);
  };

  return (
    <aside className="flex w-44 shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-card">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-umber">{t('canvas.pages')}</span>
        <span className="flex gap-1">
          <button
            type="button"
            aria-label="Undo"
            onClick={() => editor.undo()}
            className="rounded-lg px-1.5 py-0.5 text-[14px] text-umber transition-colors hover:bg-canvas"
          >
            ↺
          </button>
          <button
            type="button"
            aria-label="Redo"
            onClick={() => editor.redo()}
            className="rounded-lg px-1.5 py-0.5 text-[14px] text-umber transition-colors hover:bg-canvas"
          >
            ↻
          </button>
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <ul className="flex flex-col gap-1">
          {pages.map((page, i) => {
            const active = page.id === currentId;
            return (
              <li key={page.id} className="group relative">
                <button
                  type="button"
                  onClick={() => editor.setCurrentPage(page.id)}
                  onDoubleClick={() => {
                    setRenamingId(page.id);
                    setDraft(page.name);
                  }}
                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[13.5px] transition-colors ${
                    active ? 'bg-accent font-semibold text-white' : 'text-ink hover:bg-canvas'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[12px] font-semibold ${
                      active ? 'bg-white/25 text-white' : 'bg-canvas text-umber'
                    }`}
                  >
                    {i + 1}
                  </span>
                  {renamingId === page.id ? (
                    <input
                      ref={inputRef}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full min-w-0 rounded-md border border-accent bg-paper px-1.5 py-0.5 text-[13px] text-ink outline-none"
                    />
                  ) : (
                    <span className="truncate">{page.name}</span>
                  )}
                </button>
                {pages.length > 1 && renamingId !== page.id && (
                  <button
                    type="button"
                    aria-label={`Delete ${page.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      editor.deletePage(page.id);
                    }}
                    className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-[13px] opacity-0 transition-opacity group-hover:opacity-100 ${
                      active ? 'text-white/80 hover:bg-white/20' : 'text-muted hover:bg-line'
                    }`}
                  >
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="border-t border-line p-2">
        <button
          type="button"
          onClick={addPage}
          className="w-full rounded-xl border border-dashed border-accent/50 px-3 py-2 text-[13px] font-semibold text-accent transition-colors hover:bg-canvas"
        >
          {t('canvas.addPage')}
        </button>
      </div>
    </aside>
  );
}
