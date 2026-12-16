import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ShapeUtil, HTMLContainer, T, Rectangle2d, type TLIndicatorPath } from 'tldraw';
import { resolveAudioUrl } from '../notes/api.ts';
import { useT } from '../i18n.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function PlayerControls({ src, name }: { src: string; name: string }) {
  const t = useT();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [resolved, setResolved] = useState('');
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    let alive = true;
    resolveAudioUrl(src)
      .then((u) => alive && setResolved(u))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [src]);

  useEffect(() => {
    if (!resolved) return;
    const a = new Audio();
    a.preload = 'metadata';
    a.src = resolved;
    a.playbackRate = rate;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setDur(a.duration);
    const onEnd = () => setPlaying(false);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('ended', onEnd);
    audioRef.current = a;
    return () => {
      a.pause();
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('ended', onEnd);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const toggleRate = () => {
    const next = rate === 1 ? 0.75 : 1;
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const seekFromClientX = (clientX: number, bar: HTMLElement) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    const rect = bar.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    a.currentTime = frac * dur;
    setTime(frac * dur);
  };

  const onBarDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const bar = e.currentTarget;
    seekFromClientX(e.clientX, bar);
    const onMove = (ev: PointerEvent) => seekFromClientX(ev.clientX, bar);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const frac = dur > 0 ? time / dur : 0;

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* drag handle / label */}
      <div className="flex items-center gap-2 border-b border-line bg-subtle/60 px-3 py-1.5">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="shrink-0 text-muted">
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </svg>
        <span className="truncate text-[12px] font-medium text-umber">{name || 'audio'}</span>
      </div>

      {/* controls */}
      <div className="flex flex-1 items-center gap-2.5 px-3">
        <button
          type="button"
          onClick={toggle}
          disabled={!resolved}
          title={playing ? 'Pause' : 'Play'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
        >
          {playing ? (
            <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1.5" width="3.5" height="11" rx="1" /><rect x="8.5" y="1.5" width="3.5" height="11" rx="1" /></svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor"><path d="M3.5 1.8c0-.8.9-1.3 1.6-.9l7 4.7c.6.4.6 1.4 0 1.8l-7 4.7c-.7.4-1.6-.1-1.6-.9V1.8z" /></svg>
          )}
        </button>

        <div
          role="slider"
          aria-label={t('notes.share')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(frac * 100)}
          className="relative h-5 min-w-0 flex-1 cursor-pointer"
          onPointerDown={onBarDown}
        >
          <div className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
          <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent-warm" style={{ width: `${frac * 100}%` }} />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-warm bg-surface shadow-card"
            style={{ left: `${frac * 100}%` }}
          />
        </div>

        <span className="shrink-0 tabular-nums text-[11.5px] text-muted">
          {formatTime(time)} / {formatTime(dur)}
        </span>

        <button
          type="button"
          onClick={toggleRate}
          title="Speed"
          className="shrink-0 rounded-md border border-line-strong bg-surface px-1.5 py-1 text-[11px] font-semibold text-accent hover:bg-accent-soft transition-colors"
        >
          {rate === 1 ? '1.0x' : '0.75x'}
        </button>
      </div>
    </div>
  );
}

export class AudioShapeUtil extends ShapeUtil<any> {
  static override type = 'cd-audio' as const;
  static override props = {
    src: T.string,
    name: T.string,
    w: T.number,
    h: T.number,
  };

  override getDefaultProps(): any {
    return { src: '', name: '', w: 340, h: 96 };
  }

  override getGeometry(shape: any) {
    return new Rectangle2d({ x: 0, y: 0, width: shape.props.w, height: shape.props.h, isFilled: true });
  }

  override canResize() {
    return false;
  }

  override component(shape: any) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          pointerEvents: 'all',
        }}
      >
        <PlayerControls src={shape.props.src} name={shape.props.name} />
      </HTMLContainer>
    );
  }

  override getIndicatorPath(): TLIndicatorPath | undefined {
    return undefined;
  }
}
