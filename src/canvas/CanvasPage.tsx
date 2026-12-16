import { useEffect, useRef, useState } from 'react';
import { Tldraw, type Editor } from 'tldraw';
import 'tldraw/tldraw.css';
import { AudioShapeUtil } from './AudioShape.tsx';
import { loadCanvasDoc, saveCanvasDoc } from './api.ts';
import { setCanvasTextHandler } from './bus.ts';
import PagePanel from './PagePanel.tsx';
import { uploadAudio } from '../notes/api.ts';
import { useT } from '../i18n.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function CanvasPage() {
  const t = useT();
  const editorRef = useRef<Editor | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMount = (editor: Editor) => {
    editorRef.current = editor;
    setEditor(editor);
    loadCanvasDoc()
      .then((doc) => {
        if (doc) {
          try {
            editor.loadSnapshot(doc as any);
          } catch {
            // corrupted snapshot — start fresh
          }
        }
        // Whiteboard-style: the text tool is the default — click anywhere and type.
        editor.setCurrentTool('text');
        // Zoom is locked at 100% — snap any previously saved camera back to it.
        try {
          (editor as any).resetZoom?.();
        } catch {
          // ignore
        }
        // Receive sentences sent from the listening transcript etc.
        let sentCount = 0;
        setCanvasTextHandler((text: string) => {
          const center = editor.getViewportPageBounds().center;
          const x = center.x - 160;
          const y = center.y - 100 + sentCount * 44;
          sentCount += 1;
          (editor as any).createShape({
            type: 'text',
            x,
            y,
            props: {
              richText: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
              autoSize: true,
            },
          });
        });
        setReady(true);
      })
      .catch(() => {
        editor.setCurrentTool('text');
        setReady(true);
      });

    const scheduleSave = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        setSaveState('saving');
        saveCanvasDoc(editor.getSnapshot() as unknown)
          .then(() => {
            setSaveState('saved');
            setTimeout(() => setSaveState('idle'), 1500);
          })
          .catch(() => setSaveState('idle'));
      }, 800);
    };

    // Document changes: shapes, pages, etc.
    const unsub = editor.store.listen(scheduleSave, { source: 'user', scope: 'document' });
    // Session changes: current page, camera — so a page switch survives reload.
    const unsubSession = editor.store.listen(scheduleSave, { source: 'user', scope: 'session' });
    (editor as any).__canvasUnsub = () => {
      unsub();
      unsubSession();
    };
  };

  useEffect(() => {
    return () => {
      const editor = editorRef.current as any;
      editor?.__canvasUnsub?.();
      setCanvasTextHandler(null);
    };
  }, []);

  const addAudio = async (file: File | undefined) => {
    if (!file || !editorRef.current) return;
    setError(null);
    try {
      const url = await uploadAudio(file);
      const editor = editorRef.current;
      const center = editor.getViewportPageBounds().center;
      const jitter = () => Math.round((Math.random() - 0.5) * 80);
      (editor as any).createShape({
        type: 'cd-audio',
        x: center.x - 170 + jitter(),
        y: center.y - 48 + jitter(),
        props: { src: url, name: file.name },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-[1.5rem] font-semibold text-ink">
            {t('canvas.title')} <span className="text-accent">{t('canvas.zh')}</span>
          </h1>
          <p className="text-[13.5px] text-umber">{t('canvas.subtitle')}</p>
          <p className="mt-1 text-[12.5px] text-muted">{t('canvas.hint')}</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-[12.5px] text-muted">
            {saveState === 'saving' ? t('notes.saving') : saveState === 'saved' ? `✓ ${t('notes.saved')}` : ''}
          </span>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
          >
            {t('canvas.addAudio')}
          </button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => addAudio(e.target.files?.[0])} />

      {error && <div className="mb-3 rounded-xl border border-rust-border bg-rust-bg px-4 py-2.5 text-sm text-rust">{error}</div>}

      <div className="flex gap-3" style={{ height: '72vh' }}>
        {editor && <PagePanel editor={editor} />}
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-line shadow-card">
          <Tldraw
            shapeUtils={[AudioShapeUtil as never]}
            onMount={handleMount}
            cameraOptions={{ zoomSteps: [1], wheelBehavior: 'pan' }}
          />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-canvas text-muted">{t('notes.loading')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
