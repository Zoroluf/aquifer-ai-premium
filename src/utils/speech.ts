// Safe Web Speech API wrappers with permission handling, overlap prevention,
// bilingual EN/AR voice selection, and graceful fallbacks for unsupported browsers.

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export type MicPermissionResult = 'granted' | 'denied' | 'unavailable' | 'error';

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Explicitly requests microphone permission via getUserMedia and releases
 * the temporary track immediately so SpeechRecognition can claim the mic cleanly.
 */
export async function requestMicrophonePermission(): Promise<MicPermissionResult> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return 'unavailable';
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch (err) {
    if (err instanceof DOMException) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        return 'denied';
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        return 'unavailable';
      }
    }
    return 'error';
  }
}

// Monotonic token to prevent stale onend/onerror callbacks from interrupted utterances
let activeSpeechToken = 0;

function pickBestVoice(text: string): { voice: SpeechSynthesisVoice | undefined; lang: string } {
  const isArabic = /[\u0600-\u06FF]/.test(text);
  const targetLang = isArabic ? 'ar-AE' : 'en-US';
  const voices = window.speechSynthesis.getVoices();

  if (isArabic) {
    const arVoice =
      voices.find((v) => /^ar-AE/i.test(v.lang)) ||
      voices.find((v) => /^ar/i.test(v.lang));
    return { voice: arVoice, lang: arVoice?.lang || targetLang };
  }

  const enVoice =
    voices.find(
      (v) =>
        /en-(GB|US)/i.test(v.lang) &&
        /(Google|Samantha|Daniel|Natural|Aria|Microsoft|Siri)/i.test(v.name),
    ) || voices.find((v) => /^en/i.test(v.lang));

  return { voice: enVoice, lang: enVoice?.lang || targetLang };
}

export function speakText(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: (reason?: string) => void },
): () => void {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onEnd?.();
    return () => {};
  }

  const trimmed = text.trim();
  if (!trimmed) {
    callbacks?.onEnd?.();
    return () => {};
  }

  // Cancel any active or queued speech so responses never overlap
  const token = ++activeSpeechToken;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  const { voice, lang } = pickBestVoice(trimmed);
  utterance.lang = lang;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.98;
  utterance.pitch = 0.98;

  utterance.onstart = () => {
    if (token !== activeSpeechToken) return;
    callbacks?.onStart?.();
  };

  utterance.onend = () => {
    if (token !== activeSpeechToken) return;
    callbacks?.onEnd?.();
  };

  utterance.onerror = (ev) => {
    if (token !== activeSpeechToken) return;
    // Interrupting/canceling speech is intentional and not a user-facing error
    if (ev.error === 'interrupted' || ev.error === 'canceled') {
      callbacks?.onEnd?.();
      return;
    }
    callbacks?.onError?.(ev.error);
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    if (token === activeSpeechToken) {
      activeSpeechToken += 1;
      window.speechSynthesis.cancel();
    }
  };
}

export function stopSpeaking(): void {
  activeSpeechToken += 1;
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
