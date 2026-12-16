import { useEffect, useMemo, useState } from 'react';
import type { MediaObject } from '../../shared/types.ts';
import { toPinyin } from './questions/QuestionHint.tsx';
import { pickVoice, speakText } from '../speech.ts';
import { splitSentences } from '../utils.ts';
import { pick, useLang, useT } from '../i18n.tsx';
import { DEMO } from '../notes/mode.ts';
import { sendTextToCanvas } from '../canvas/bus.ts';
import type { StringKey } from '../strings.ts';

interface Props {
  media: MediaObject;
  /** After submission the English translation is also revealed. */
  locked: boolean;
}

/**
 * On-demand listening transcript: Chinese + pinyin per sentence, each sentence
 * clickable for repeated listening. Translation unlocks after submission.
 */
export default function TranscriptPanel({ media, locked }: Props) {
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [noticeKey, setNoticeKey] = useState<StringKey | null>(null);
  const sentences = useMemo(() => splitSentences(media.transcript), [media.transcript]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const update = () => {
      const { noticeKey } = pickVoice();
      setNoticeKey(noticeKey);
    };
    update();
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update);
  }, []);

  const playSentence = (sentence: string, idx: number) => {
    const { voice } = pickVoice();
    setPlayingIdx(idx);
    const ok = speakText(sentence, {
      lang: media.lang,
      rate: media.rateSlow,
      voice,
      onend: () => setPlayingIdx((cur) => (cur === idx ? null : cur)),
    });
    if (!ok) setPlayingIdx(null);
  };

  const translation = pick(lang, media.transcriptEn, media.transcriptRu);

  return (
    <div className="mt-3 rounded-xl border border-line bg-subtle/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-umber hover:text-ink transition-colors"
      >
        <span>{open ? t('transcript.hide') : t('transcript.show')}</span>
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-line px-4 py-3">
          <p className="mb-2.5 text-[12px] text-muted">
            {t('transcript.note')}
            {!DEMO && <> · {t('transcript.sendToCanvasHint')}</>}
          </p>
          <div className="space-y-2.5">
            {sentences.map((sentence, idx) => (
              <div
                key={idx}
                className={`group flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                  playingIdx === idx ? 'bg-accent-soft' : 'hover:bg-surface'
                }`}
              >
                <button
                  type="button"
                  onClick={() => playSentence(sentence, idx)}
                  title={t('transcript.listenSentence')}
                  className="mt-1 shrink-0 text-muted hover:text-accent transition-colors"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5 6 9H2v6h4l5 4z" />
                    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                    <path d="M18.6 5.4a9 9 0 0 1 0 13.2" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => playSentence(sentence, idx)}
                  title={t('transcript.listenSentence')}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block font-display text-[1.05rem] leading-relaxed tracking-[0.02em] text-ink">
                    {sentence}
                  </span>
                  <span className="pinyin block text-umber">{toPinyin(sentence)}</span>
                </button>
                {!DEMO && (
                  <button
                    type="button"
                    onClick={() => sendTextToCanvas(sentence)}
                    title={t('transcript.sendToCanvas')}
                    className="mt-1 shrink-0 rounded-md p-1 text-muted/70 transition-colors hover:bg-accent-soft hover:text-accent"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="12" height="12" rx="2" />
                      <path d="M9 15v3a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-3" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          {locked && translation && (
            <p className="mt-3 border-t border-line/70 pt-2.5 text-[13.5px] leading-relaxed text-umber">
              {translation}
            </p>
          )}
          {noticeKey && <p className="mt-2 text-[12px] leading-snug text-ochre">{t(noticeKey)}</p>}
        </div>
      )}
    </div>
  );
}
