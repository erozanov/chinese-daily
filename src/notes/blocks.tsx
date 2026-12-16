import { useEffect, useRef, useState } from 'react';
import { createReactBlockSpec } from '@blocknote/react';
import { BlockNoteSchema, defaultBlockSpecs } from '@blocknote/core';
import { pickVoice, speakText } from '../speech.ts';
import { resolveAudioUrl } from './api.ts';
import { useT } from '../i18n.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */

function WarmAudio({ src, name }: { src: string; name: string }) {
  const t = useT();
  const [resolved, setResolved] = useState<string>('');
  useEffect(() => {
    let url = '';
    let alive = true;
    resolveAudioUrl(src)
      .then((u) => {
        if (alive) {
          url = u;
          setResolved(u);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [src]);

  return (
    <div className="rounded-xl border border-line bg-subtle px-3.5 py-3">
      {name && <p className="mb-1.5 text-[12.5px] font-medium text-umber">{name}</p>}
      {resolved ? (
        <audio controls preload="metadata" src={resolved} className="h-9 w-full" />
      ) : (
        <p className="text-[12.5px] text-muted">{t('notes.audioLoading')}</p>
      )}
    </div>
  );
}

export const audioBlock = createReactBlockSpec(
  {
    type: 'audio',
    propSchema: {
      src: { default: '' },
      name: { default: '' },
    },
    content: 'none',
  },
  {
    render: ({ block }) => <WarmAudio src={block.props.src as string} name={block.props.name as string} />,
  }
);

function TtsView({
  text,
  readOnly,
  onChange,
}: {
  text: string;
  readOnly: boolean;
  onChange: (text: string) => void;
}) {
  const t = useT();
  const [playing, setPlaying] = useState(false);
  const onendRef = useRef<(() => void) | null>(null);
  onendRef.current = () => setPlaying(false);

  const play = () => {
    if (!text.trim()) return;
    const { voice } = pickVoice();
    setPlaying(true);
    const ok = speakText(text, { lang: 'zh-TW', rate: 0.85, voice, onend: () => onendRef.current?.() });
    if (!ok) setPlaying(false);
  };

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-accent-warm/40 bg-accent-soft/50 px-3.5 py-2.5">
      <button
        type="button"
        onClick={play}
        title={t('games.listen')}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-colors ${
          playing ? 'bg-accent-warm' : 'bg-accent hover:bg-accent-hover'
        }`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
        </svg>
      </button>
      {readOnly ? (
        <span className="font-display text-[1.05rem] text-ink">{text}</span>
      ) : (
        <input
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t('notes.ttsPlaceholder')}
          lang="zh-Hant"
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-display text-[1.05rem] text-ink placeholder:text-muted/60 focus:border-accent outline-none"
        />
      )}
    </div>
  );
}

export const ttsBlock = createReactBlockSpec(
  {
    type: 'tts',
    propSchema: {
      text: { default: '' },
    },
    content: 'none',
  },
  {
    render: ({ block, editor }) => (
      <TtsView
        text={block.props.text as string}
        readOnly={!editor.isEditable}
        onChange={(text) => editor.updateBlock(block, { props: { text } } as never)}
      />
    ),
  }
);

export const warmSchema = BlockNoteSchema.create({
  blockSpecs: { ...defaultBlockSpecs, audio: audioBlock(), tts: ttsBlock() } as never,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as any);

export function plainTextFromBlocks(blocks: any[]): string {
  const parts: string[] = [];
  const walk = (list: any[]) => {
    for (const b of list) {
      if (b.type === 'audio') parts.push(`🔊 ${b.props?.name ?? ''}`.trim());
      else if (b.type === 'tts') parts.push(b.props?.text ?? '');
      else if (Array.isArray(b.content)) {
        for (const inline of b.content) if (inline?.text) parts.push(inline.text);
      }
      if (Array.isArray(b.children) && b.children.length) walk(b.children);
    }
  };
  walk(blocks);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
