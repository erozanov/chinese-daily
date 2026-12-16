import { useEffect, useRef, useState } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import { fetchNote, saveNote, deleteNote, uploadFile, type Note } from './api.ts';
import { warmSchema, plainTextFromBlocks } from './blocks.tsx';
import { encodeShare, shareUrlFor } from './share.ts';
import { useT } from '../i18n.tsx';

interface Props {
  noteId: string;
  onBack: () => void;
}

async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export default function NoteEditor({ noteId, onBack }: Props) {
  const t = useT();
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [share, setShare] = useState<{ url: string; len: number } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<Note | null>(null);
  noteRef.current = note;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useCreateBlockNote({
    schema: warmSchema,
    uploadFile: async (file: File) => uploadFile(file),
  });

  useEffect(() => {
    fetchNote(noteId)
      .then((n) => {
        setNote(n);
        setTitle(n.title);
        if (Array.isArray(n.blocks) && n.blocks.length > 0) {
          editor.replaceBlocks(editor.document, n.blocks as never);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load note.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  const persist = (blocks: unknown[], nextTitle: string) => {
    setSaveState('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveNote({ id: noteId, title: nextTitle, blocks, textPreview: plainTextFromBlocks(blocks as never) })
        .then((n) => {
          setNote(n);
          setSaveState('saved');
          setTimeout(() => setSaveState('idle'), 1500);
        })
        .catch(() => setSaveState('idle'));
    }, 700);
  };

  const handleChange = () => {
    persist(editor.document as unknown[], title);
  };

  const handleTitle = (value: string) => {
    setTitle(value);
    persist(editor.document as unknown[], value);
  };

  const insertBlock = (block: object) => {
    const pos = editor.getTextCursorPosition();
    editor.insertBlocks([block as never], pos.block, 'after');
  };

  const handleAudioFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const url = await uploadFile(file);
      insertBlock({ type: 'audio', props: { src: url, name: file.name } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleMediaFile = async (file: File | undefined, blockType: 'image' | 'video') => {
    if (!file) return;
    setError(null);
    try {
      const url = await uploadFile(file);
      insertBlock({ type: blockType, props: { url, name: file.name } } as object);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleShare = async () => {
    const blocks = editor.document as unknown[];
    const payload = await encodeShare({ title: title || t('notes.untitled'), blocks });
    const url = shareUrlFor(payload);
    setShare({ url, len: url.length });
    setCopied(null);
  };

  const telegramText = (url: string) => `🗺 ${title || t('notes.untitled')}\n\n${url}`;

  const handleDelete = async () => {
    if (!window.confirm(t('notes.delete') + '?')) return;
    await deleteNote(noteId);
    onBack();
  };

  if (error) {
    return (
      <div>
        <p className="mb-4 rounded-xl border border-rust-border bg-rust-bg px-5 py-4 text-rust">{error}</p>
        <button type="button" onClick={onBack} className="text-sm font-medium text-accent hover:text-accent-hover">
          {t('notes.back')}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="text-sm font-medium text-umber hover:text-ink transition-colors">
          {t('notes.back')}
        </button>
        <span className="text-[12.5px] text-muted">
          {saveState === 'saving' ? t('notes.saving') : saveState === 'saved' ? `✓ ${t('notes.saved')}` : ''}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => imageRef.current?.click()}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
          >
            {t('notes.addImage')}
          </button>
          <button
            type="button"
            onClick={() => videoRef.current?.click()}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
          >
            {t('notes.addVideo')}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
          >
            {t('notes.addAudio')}
          </button>
          <button
            type="button"
            onClick={() => insertBlock({ type: 'tts', props: { text: '' } })}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-umber hover:bg-subtle transition-colors"
          >
            {t('notes.addTts')}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
          >
            {t('notes.share')}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-rust-bg hover:text-rust transition-colors"
          >
            {t('notes.delete')}
          </button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => handleAudioFile(e.target.files?.[0])} />
      <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void handleMediaFile(e.target.files?.[0], 'image'); e.target.value = ''; }} />
      <input ref={videoRef} type="file" accept="video/*" className="hidden" onChange={(e) => { void handleMediaFile(e.target.files?.[0], 'video'); e.target.value = ''; }} />

      <input
        value={title}
        onChange={(e) => handleTitle(e.target.value)}
        placeholder={t('notes.untitled')}
        className="mb-3 w-full bg-transparent font-display text-[1.6rem] font-semibold text-ink placeholder:text-muted/50 focus:outline-none"
      />

      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-card">
        <BlockNoteView editor={editor} onChange={handleChange} theme="light" className="bn-warm" />
      </div>

      {share && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={() => setShare(null)} />
          <div className="relative w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-lift">
            <h3 className="font-display text-xl font-semibold text-ink">{t('notes.shareTitle')}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-umber">{t('notes.shareBody')}</p>
            <p className={`mt-3 rounded-lg border px-3.5 py-2.5 text-[13px] ${share.len <= 4000 ? 'border-sage-border bg-sage-bg text-sage' : 'border-ochre-border bg-ochre-bg text-ochre'}`}>
              {share.len} {t(share.len <= 4000 ? 'notes.sizeOk' : 'notes.tooLong')}
            </p>
            {share.len > 4000 && <p className="mt-2 text-[12.5px] text-ochre">{t('notes.tooLong')}</p>}
            <div className="mt-4 break-all rounded-lg bg-subtle px-3.5 py-2.5 font-mono text-[11.5px] leading-snug text-umber">
              {share.url.slice(0, 180)}
              {share.url.length > 180 ? '…' : ''}
            </div>
            <p className="mt-2 text-[12.5px] text-muted">{t('notes.telegramTip')}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setShare(null)}
                className="rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-umber hover:bg-subtle transition-colors"
              >
                {t('confirm.cancel')}
              </button>
              <button
                type="button"
                onClick={() => copyText(share.url).then(() => setCopied('link'))}
                className="rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-umber hover:bg-subtle transition-colors"
              >
                {copied === 'link' ? `✓ ${t('notes.copied')}` : t('notes.copyLink')}
              </button>
              <button
                type="button"
                onClick={() => copyText(telegramText(share.url)).then(() => setCopied('tg'))}
                className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
              >
                {copied === 'tg' ? `✓ ${t('notes.copied')}` : t('notes.copyTelegram')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
