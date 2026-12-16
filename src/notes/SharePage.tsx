import { useEffect, useState } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import { decodeShare, type SharedNote } from './share.ts';
import { saveNote } from './api.ts';
import { plainTextFromBlocks, warmSchema } from './blocks.tsx';
import { useT } from '../i18n.tsx';

/** Minimal read-only page for notes shared via #share=… link. */
export default function SharePage({ payload }: { payload: string }) {
  const t = useT();
  const [note, setNote] = useState<SharedNote | null | 'invalid'>('invalid');

  useEffect(() => {
    decodeShare(payload).then((n) => setNote(n));
  }, [payload]);

  useEffect(() => {
    document.title = note && note !== 'invalid' && note.title ? `${note.title} · Chinese Daily` : 'Chinese Daily · 每日中文';
  }, [note]);

  const editor = useCreateBlockNote({ schema: warmSchema });

  useEffect(() => {
    if (note && note !== 'invalid' && note.blocks.length > 0) {
      editor.replaceBlocks(editor.document, note.blocks as never);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);

  if (note === 'invalid' || note === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="text-umber">{t('notes.invalidShare')}</p>
          <a href={import.meta.env.BASE_URL} className="mt-4 inline-block font-medium text-accent hover:text-accent-hover">
            {t('notes.openApp')}
          </a>
        </div>
      </div>
    );
  }

  const saveToMine = async () => {
    await saveNote({
      title: note.title,
      blocks: note.blocks,
      textPreview: plainTextFromBlocks(note.blocks as never),
    });
    window.location.hash = '';
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink">
            Chinese Daily <span className="text-accent">每日中文</span>
          </span>
          <span className="rounded-full border border-line bg-subtle px-3 py-1 text-[12px] font-medium text-umber">
            {t('notes.readOnly')}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={saveToMine}
              className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
            >
              {t('notes.saveToMine')}
            </button>
            <a
              href={import.meta.env.BASE_URL}
              className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
            >
              {t('notes.openApp')}
            </a>
          </div>
        </div>

        <h1 className="mb-4 font-display text-[1.7rem] font-semibold text-ink">{note.title || t('notes.untitled')}</h1>
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6 shadow-card">
          <BlockNoteView editor={editor} editable={false} theme="light" className="bn-warm" />
        </div>
      </div>
    </div>
  );
}
