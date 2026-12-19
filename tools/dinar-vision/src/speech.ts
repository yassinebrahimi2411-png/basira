import type { Lang } from './types.js';

/** BCP-47 tags to try, best first. Kabyle has no mainstream TTS voice: it is usually unavailable. */
export function voiceCandidates(lang: Lang): string[] {
  switch (lang) {
    case 'ar': return ['ar-DZ', 'ar-MA', 'ar-SA', 'ar'];
    case 'fr': return ['fr-DZ', 'fr-FR', 'fr'];
    case 'en': return ['en-GB', 'en-US', 'en'];
    case 'kab': return ['kab', 'kab-DZ', 'zgh', 'ber'];
  }
}

export interface VoiceLike {
  lang: string;
}

/** Pick the best installed voice for a language, or undefined if none. */
export function selectVoice<T extends VoiceLike>(voices: readonly T[], lang: Lang): T | undefined {
  const norm = (s: string) => s.replace('_', '-').toLowerCase();
  const cands = voiceCandidates(lang).map(norm);
  for (const c of cands) {
    const exact = voices.find((v) => norm(v.lang) === c);
    if (exact) return exact;
  }
  for (const c of cands) {
    const prefix = c.split('-')[0];
    const loose = voices.find((v) => norm(v.lang).split('-')[0] === prefix);
    if (loose) return loose;
  }
  return undefined;
}

export interface SpeakOptions {
  /** When the language has no voice (typically Kabyle): speak in this language instead, or stay silent. Default 'none'. */
  fallback?: Lang | 'none';
  rate?: number;
}

/** Speak with the Web Speech API. Resolves true if something was spoken. Safe to call anywhere (no-op outside browsers). */
export async function speak(text: string, lang: Lang, opts: SpeakOptions = {}): Promise<boolean> {
  const synth: SpeechSynthesis | undefined = (globalThis as any).speechSynthesis;
  const Utter: typeof SpeechSynthesisUtterance | undefined = (globalThis as any).SpeechSynthesisUtterance;
  if (!synth || !Utter || !text) return false;
  const voices = await loadVoices(synth);
  let voice = selectVoice(voices, lang);
  if (!voice && opts.fallback && opts.fallback !== 'none') voice = selectVoice(voices, opts.fallback);
  if (!voice) return false;
  synth.cancel();
  const u = new Utter(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = opts.rate ?? 1;
  return new Promise((resolve) => {
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    synth.speak(u);
  });
}

function loadVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, 800);
  });
}
