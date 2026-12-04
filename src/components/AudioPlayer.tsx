import { useEffect, useMemo, useRef, useState } from 'react';
import type { MediaObject } from '../../shared/types.ts';
import { pickVoice, speakText } from '../speech.ts';
import { useT } from '../i18n.tsx';

type PlayState = 'idle' | 'playing' | 'paused';
type Speed = 'normal' | 'slow';

export default function AudioPlayer({ media }: { media: MediaObject }) {
  const t = useT();
  const [state, setState] = useState<PlayState>('idle');
  const [speed, setSpeed] = useState<Speed>('normal');
  const [noticeKey, setNoticeKey] = useState<ReturnType<typeof pickVoice>['noticeKey']>(null);
  const [voicesReady, setVoicesReady] = useState(false);
  const stateRef = useRef<PlayState>('idle');
  stateRef.current = state;

  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setNoticeKey('audio.notSupported');
      return;
    }
    const update = () => setVoicesReady(true);
    update();
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', update);
      window.speechSynthesis.cancel();
    };
  }, []);

  const voiceInfo = useMemo(() => (voicesReady ? pickVoice() : { voice: null, noticeKey: null }), [voicesReady]);

  const speak = (s: Speed) => {
    const ok = speakText(media.transcript, {
      lang: media.lang,
      rate: s === 'slow' ? media.rateSlow : media.rateDefault,
      voice: voiceInfo.voice,
      onend: () => setState('idle'),
    });
    if (ok) {
      setState('playing');
      setNoticeKey(voiceInfo.noticeKey);
    }
  };

  const handleMainButton = () => {
    if (state === 'playing') {
      window.speechSynthesis.pause();
      setState('paused');
    } else if (state === 'paused') {
      window.speechSynthesis.resume();
      setState('playing');
    } else {
      speak(speed);
    }
  };

  const handleReplay = () => speak(speed);

  const handleSpeed = (s: Speed) => {
    setSpeed(s);
    if (stateRef.current === 'playing') speak(s); // restart at the new speed
  };

  const mainLabel = state === 'playing' ? t('audio.pause') : state === 'paused' ? t('audio.resume') : t('audio.play');

  return (
    <div className="rounded-xl border border-line bg-subtle px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleMainButton}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white shadow-card hover:bg-accent-hover transition-colors"
          aria-label={mainLabel}
          title={mainLabel}
        >
          {state === 'playing' ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1.5" width="3.5" height="11" rx="1" /><rect x="8.5" y="1.5" width="3.5" height="11" rx="1" /></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M3.5 1.8c0-.8.9-1.3 1.6-.9l7 4.7c.6.4.6 1.4 0 1.8l-7 4.7c-.7.4-1.6-.1-1.6-.9V1.8z" /></svg>
          )}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-umber hover:bg-canvas transition-colors"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
          {t('audio.replay')}
        </button>

        <div className="flex rounded-lg border border-line-strong bg-surface p-0.5">
          {(['normal', 'slow'] as Speed[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSpeed(s)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                speed === s ? 'bg-accent text-white' : 'text-umber hover:text-ink'
              }`}
            >
              {s === 'normal' ? '1.0x' : t('audio.slow')}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
          {state === 'playing' && (
            <span className="flex items-end gap-[3px]" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-[3px] rounded-full bg-accent-warm animate-pulse"
                  style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 180}ms` }}
                />
              ))}
            </span>
          )}
          <span>{state === 'playing' ? t('audio.playing') : state === 'paused' ? t('audio.paused') : t('audio.idle')}</span>
          {voiceInfo.voice && (
            <span className="hidden sm:inline text-muted/70" title={t('audio.voice')}>
              · {voiceInfo.voice.name}
            </span>
          )}
        </div>
      </div>

      {noticeKey && <p className="mt-2.5 text-[12.5px] leading-snug text-ochre">{t(noticeKey)}</p>}
    </div>
  );
}
