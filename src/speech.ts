// Shared Web Speech helpers for Mandarin TTS.
import type { StringKey } from './strings.ts';

export interface VoicePick {
  voice: SpeechSynthesisVoice | null;
  noticeKey: StringKey | null;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

function refreshVoices(): void {
  if (!('speechSynthesis' in window)) return;
  cachedVoices = window.speechSynthesis.getVoices();
}

// Warm up voice loading as soon as the app starts (Chrome loads voices lazily)
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  }
}

function scoreVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.replace('_', '-');
  let score = 0;
  if (lang === 'zh-TW') score += 100;
  else if (lang === 'zh-HK') score += 60;
  else if (lang === 'zh-CN') score += 50;
  else if (lang.toLowerCase().startsWith('zh')) score += 30;
  else return -1;
  if (/google/i.test(v.name)) score += 20; // Google voices are noticeably clearer
  if (v.localService === false) score += 5; // network voices are usually higher quality
  return score;
}

export function pickVoice(): VoicePick {
  if (!('speechSynthesis' in window)) {
    return { voice: null, noticeKey: 'audio.notSupported' };
  }
  refreshVoices(); // re-check at call time in case voices loaded after app start
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of cachedVoices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  if (best) {
    const isTW = best.lang.replace('_', '-') === 'zh-TW';
    return {
      voice: best,
      noticeKey: isTW ? null : 'audio.noTW',
    };
  }
  return { voice: null, noticeKey: 'audio.noZh' };
}

export function speakText(
  text: string,
  opts: { lang: string; rate: number; voice?: SpeechSynthesisVoice | null; onend?: () => void }
): boolean {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  // Always pin the language so the engine picks a Chinese voice, never the system default
  utterance.lang = opts.voice?.lang ?? opts.lang;
  if (opts.voice) utterance.voice = opts.voice;
  utterance.rate = opts.rate;
  if (opts.onend) {
    utterance.onend = opts.onend;
    utterance.onerror = opts.onend;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}
