import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Info,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  RotateCw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getDemoVoiceReply,
  isLiveApiConfigured,
  sendVoiceTranscript,
} from '../../services/api';
import { renderSimpleMarkdown } from '../../utils/markdown';
import { getVoiceSessionId, resetVoiceSessionId } from '../../utils/session';
import {
  getSpeechRecognitionCtor,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  requestMicrophonePermission,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../../utils/speech';

type VoiceState = 'idle' | 'requesting-mic' | 'listening' | 'processing' | 'speaking' | 'error';

interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  disclaimer?: string;
  isDemo?: boolean;
}

interface VoiceModeOverlayProps {
  open: boolean;
  onClose: () => void;
  onConversationTurn?: (userText: string, aiText: string, sources: string[], isDemo: boolean) => void;
}

const SAMPLE_VOICE_PROMPTS = [
  'Summarise groundwater conditions in Al Dhafra',
  'Which wells need priority monitoring?',
  'Explain the salinity trend',
];

export function VoiceModeOverlay({ open, onClose, onConversationTurn }: VoiceModeOverlayProps) {
  const [status, setStatus] = useState<VoiceState>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [sessionId, setSessionId] = useState(() => getVoiceSessionId());
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [lastAssistantText, setLastAssistantText] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<'demo' | 'live' | 'error'>(
    isLiveApiConfigured() ? 'live' : 'demo',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recognitionLang, setRecognitionLang] = useState<'en-US' | 'ar-AE'>('en-US');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stopSpeakRef = useRef<(() => void) | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const sttSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, interimTranscript, status]);

  const stopAudioAndMic = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore abort errors if already stopped
    }
    recognitionRef.current = null;
    stopSpeakRef.current?.();
    stopSpeakRef.current = null;
    stopSpeaking();
  }, []);

  useEffect(() => {
    if (!open) {
      stopAudioAndMic();
      setStatus('idle');
      setInterimTranscript('');
      setErrorMsg(null);
    } else {
      setSessionId(getVoiceSessionId());
    }
    return () => stopAudioAndMic();
  }, [open, stopAudioAndMic]);

  // Allow Escape key to close cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudioAndMic();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, stopAudioAndMic]);

  const speakResponse = useCallback(
    (text: string) => {
      if (!ttsSupported || muted || !text.trim()) {
        setStatus('idle');
        return;
      }
      stopSpeakRef.current?.();
      setStatus('speaking');
      stopSpeakRef.current = speakText(text, {
        onStart: () => {
          if (isMountedRef.current) setStatus('speaking');
        },
        onEnd: () => {
          if (isMountedRef.current) setStatus('idle');
        },
        onError: (reason) => {
          if (!isMountedRef.current) return;
          setErrorMsg(
            reason
              ? `Speech playback interrupted (${reason}). You can tap Repeat Response to try again.`
              : 'Unable to play spoken response in this browser.',
          );
          setStatus('idle');
        },
      });
    },
    [ttsSupported, muted],
  );

  const processTranscript = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) {
        setStatus('idle');
        return;
      }

      // Cancel any ongoing speech before sending a new user turn (barge-in / interrupt support)
      stopSpeakRef.current?.();
      stopSpeaking();

      const seq = ++requestSeqRef.current;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setInterimTranscript('');
      setErrorMsg(null);
      setLastFailedPrompt(null);
      setStatus('processing');
      setTurns((prev) => [
        ...prev,
        { id: `vu-${Date.now()}`, role: 'user', text: cleaned, timestamp: now },
      ]);

      const res = await sendVoiceTranscript(cleaned);
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      if (!res.data || res.error) {
        setConnectionState('error');
        setLastFailedPrompt(cleaned);
        setErrorMsg(
          res.error || 'WF05 /voice did not return a valid AI response.',
        );
        setStatus('error');
        return;
      }

      const payload = res.data;
      setConnectionState(res.isDemo ? 'demo' : 'live');

      const aiTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastAssistantText(payload.reply);
      setTurns((prev) => [
        ...prev,
        {
          id: `va-${Date.now() + 1}`,
          role: 'assistant',
          text: payload.reply,
          timestamp: aiTime,
          disclaimer: payload.disclaimer,
          isDemo: res.isDemo,
        },
      ]);

      onConversationTurn?.(cleaned, payload.reply, payload.sources, res.isDemo);
      speakResponse(payload.reply);
    },
    [onConversationTurn, speakResponse],
  );

  const handleUseDemoFallback = () => {
    if (!lastFailedPrompt) return;
    const fallback = getDemoVoiceReply(lastFailedPrompt);
    const aiTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setConnectionState('demo');
    setLastAssistantText(fallback.reply);
    setTurns((prev) => [
      ...prev,
      {
        id: `va-demo-${Date.now()}`,
        role: 'assistant',
        text: fallback.reply,
        timestamp: aiTime,
        disclaimer: fallback.disclaimer,
        isDemo: true,
      },
    ]);
    onConversationTurn?.(lastFailedPrompt, fallback.reply, fallback.sources, true);
    speakResponse(fallback.reply);
  };

  const startListening = async () => {
    // Interrupt any active speech or prior recognition session cleanly
    stopAudioAndMic();
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setInterimTranscript('');

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatus('error');
      setErrorMsg(
        'Speech recognition is not supported in this browser. Use Google Chrome or Microsoft Edge for live microphone input, or type / pick a sample prompt below.',
      );
      return;
    }

    setStatus('requesting-mic');
    const permission = await requestMicrophonePermission();
    if (!isMountedRef.current) return;

    if (permission === 'denied') {
      setStatus('error');
      setErrorMsg(
        'Microphone permission was denied. Enable microphone access for this site in your browser settings, or use the text input / sample prompts below.',
      );
      return;
    }
    if (permission === 'unavailable') {
      setStatus('error');
      setErrorMsg(
        'No active microphone was detected. Connect a microphone or use the text input / sample prompts below.',
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = recognitionLang;
      recognitionRef.current = rec;

      let finalCaptured = '';
      let hadError = false;

      rec.onstart = () => {
        if (isMountedRef.current) setStatus('listening');
      };

      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalCaptured += piece + ' ';
          } else {
            interim += piece;
          }
        }
        setInterimTranscript((finalCaptured + interim).trim());
      };

      rec.onerror = (ev) => {
        hadError = true;
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setErrorMsg(
            'Microphone permission denied. Allow mic access in browser settings or use text input below.',
          );
          setStatus('error');
        } else if (ev.error === 'no-speech') {
          setErrorMsg('No speech was detected. Tap Speak and try again.');
          setStatus('idle');
        } else if (ev.error === 'aborted') {
          setStatus('idle');
        } else {
          setErrorMsg(`Voice recognition error: ${ev.error}.`);
          setStatus('error');
        }
      };

      rec.onend = () => {
        const text = finalCaptured.trim();
        if (text) {
          void processTranscript(text);
        } else if (!hadError && isMountedRef.current) {
          setStatus((s) => (s === 'listening' ? 'idle' : s));
        }
      };

      rec.start();
    } catch {
      setStatus('error');
      setErrorMsg('Unable to start speech recognition. Please check microphone permissions.');
    }
  };

  const stopSpeakingOnly = () => {
    stopSpeakRef.current?.();
    stopSpeakRef.current = null;
    stopSpeaking();
    setStatus('idle');
  };

  const stopListeningOrSpeaking = () => {
    stopAudioAndMic();
    setInterimTranscript('');
    setStatus('idle');
  };

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (next && status === 'speaking') {
        stopSpeakingOnly();
      }
      return next;
    });
  };

  const handleRepeat = () => {
    if (!lastAssistantText || !ttsSupported) return;
    if (muted) setMuted(false);
    stopSpeakRef.current?.();
    stopSpeaking();
    setStatus('speaking');
    stopSpeakRef.current = speakText(lastAssistantText, {
      onStart: () => {
        if (isMountedRef.current) setStatus('speaking');
      },
      onEnd: () => {
        if (isMountedRef.current) setStatus('idle');
      },
      onError: (reason) => {
        if (!isMountedRef.current) return;
        setErrorMsg(
          reason
            ? `Speech replay error (${reason}).`
            : 'Unable to replay spoken response in this browser.',
        );
        setStatus('idle');
      },
    });
  };

  const handleEndSession = () => {
    requestSeqRef.current += 1;
    stopAudioAndMic();
    const nextId = resetVoiceSessionId();
    setSessionId(nextId);
    setTurns([]);
    setLastAssistantText('');
    setLastFailedPrompt(null);
    setConnectionState(isLiveApiConfigured() ? 'live' : 'demo');
    setInterimTranscript('');
    setErrorMsg(null);
    setStatus('idle');
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim() || status === 'processing') return;
    const text = manualInput.trim();
    setManualInput('');
    void processTranscript(text);
  };

  const bars = Array.from({ length: 24 }, (_, i) => i);

  const statusLabel =
    status === 'requesting-mic'
      ? 'Requesting microphone access...'
      : status === 'listening'
      ? 'Listening — speak now'
      : status === 'processing'
      ? 'Processing via /voice...'
      : status === 'speaking'
      ? 'Speaking response'
      : status === 'error'
      ? 'Attention needed'
      : 'Ready to listen';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col bg-midnight/95 p-4 backdrop-blur-2xl sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="AQUIFER AI Voice Agent"
        >
          {/* Ambient radial glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                status === 'listening'
                  ? 'radial-gradient(circle at 38% 48%, rgba(34,211,238,0.22) 0%, transparent 56%)'
                  : status === 'speaking'
                  ? 'radial-gradient(circle at 38% 48%, rgba(16,185,129,0.22) 0%, transparent 56%)'
                  : status === 'processing'
                  ? 'radial-gradient(circle at 38% 48%, rgba(20,184,166,0.2) 0%, transparent 54%)'
                  : 'radial-gradient(circle at 38% 48%, rgba(20,184,166,0.12) 0%, transparent 54%)',
            }}
          />

          {/* Top Bar */}
          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <p className="eyebrow">AQUIFER AI · Browser Voice Agent</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-dim">
                <span>
                  Session:{' '}
                  <span className="text-cyanElectric">{sessionId.slice(0, 16)}…</span>
                </span>
                <span>·</span>
                <span className="uppercase">Browser Speech API only (no paid audio)</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Connection Status Indicator */}
              {connectionState === 'live' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-emerald-200 uppercase">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Live AI · WF05 → WF04
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-amber-200 uppercase">
                  <Info className="h-3 w-3" />
                  {connectionState === 'error' ? 'Backend Unavailable' : 'Demo Mode · Simulated'}
                </span>
              )}

              {/* Recognition Language Toggle */}
              <div className="flex rounded-full border border-white/15 bg-abyss/80 p-0.5 font-mono text-[10px]">
                <button
                  onClick={() => setRecognitionLang('en-US')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    recognitionLang === 'en-US'
                      ? 'bg-cyanElectric/20 text-cyanElectric'
                      : 'text-mist hover:text-ice'
                  }`}
                  aria-pressed={recognitionLang === 'en-US'}
                >
                  EN
                </button>
                <button
                  onClick={() => setRecognitionLang('ar-AE')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    recognitionLang === 'ar-AE'
                      ? 'bg-cyanElectric/20 text-cyanElectric'
                      : 'text-mist hover:text-ice'
                  }`}
                  aria-pressed={recognitionLang === 'ar-AE'}
                >
                  AR
                </button>
              </div>

              <button
                onClick={() => {
                  stopAudioAndMic();
                  onClose();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-abyss/80 text-ice transition hover:border-cyanElectric/50"
                aria-label="Close voice mode"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Main Split Content: Animated Orb Stage + Live Transcript */}
          <div className="relative z-10 mx-auto my-4 grid min-h-0 w-full max-w-6xl flex-1 gap-5 overflow-hidden lg:grid-cols-12">
            {/* Left Stage: Orb, Waveform, State */}
            <div className="flex flex-col items-center justify-center text-center lg:col-span-6">
              <div className="relative mb-6 flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
                <motion.div
                  animate={{
                    scale:
                      status === 'listening'
                        ? [1, 1.32, 1]
                        : status === 'speaking'
                        ? [1, 1.24, 1.05, 1.2, 1]
                        : status === 'processing' || status === 'requesting-mic'
                        ? [1, 1.12, 1]
                        : [1, 1.05, 1],
                    opacity: status === 'idle' ? 0.35 : 0.72,
                  }}
                  transition={{
                    duration: status === 'speaking' ? 1.3 : status === 'listening' ? 1.7 : 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-emeraldGlow/40 via-turquoise/35 to-cyanElectric/45 blur-3xl"
                />
                <motion.div
                  animate={{
                    rotate: status === 'processing' || status === 'requesting-mic' ? 360 : 0,
                  }}
                  transition={{
                    duration: 3.2,
                    repeat: status === 'processing' || status === 'requesting-mic' ? Infinity : 0,
                    ease: 'linear',
                  }}
                  className="absolute inset-2 rounded-full border border-cyanElectric/35 border-t-cyanElectric"
                />
                <button
                  onClick={() => {
                    if (status === 'listening') stopListeningOrSpeaking();
                    else void startListening();
                  }}
                  disabled={status === 'processing' || status === 'requesting-mic' || !sttSupported}
                  className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_30%_30%,rgba(110,231,183,0.9),rgba(20,184,166,0.52)_42%,rgba(4,11,22,0.95)_82%)] shadow-[0_0_70px_rgba(34,211,238,0.45)] transition hover:scale-[1.04] disabled:opacity-60 sm:h-36 sm:w-36"
                  aria-label={
                    status === 'speaking'
                      ? 'Interrupt agent and speak'
                      : status === 'listening'
                      ? 'Stop listening'
                      : 'Start speaking'
                  }
                >
                  {status === 'speaking' ? (
                    <Volume2 className="h-10 w-10 text-ice" />
                  ) : sttSupported ? (
                    <Mic className="h-10 w-10 text-ice" />
                  ) : (
                    <MicOff className="h-10 w-10 text-ice/80" />
                  )}
                </button>
              </div>

              {/* Dynamic Waveform */}
              <div className="mb-4 flex h-9 items-center justify-center gap-1" aria-hidden="true">
                {bars.map((i) => {
                  const active = status === 'listening' || status === 'speaking';
                  return (
                    <motion.span
                      key={i}
                      animate={
                        active
                          ? { height: [6, 12 + ((i * 7) % 24), 8], opacity: [0.45, 1, 0.55] }
                          : { height: 4, opacity: 0.28 }
                      }
                      transition={{
                        duration: 0.6 + (i % 5) * 0.12,
                        repeat: active ? Infinity : 0,
                        ease: 'easeInOut',
                      }}
                      className={`w-1 rounded-full ${
                        status === 'speaking' ? 'bg-emeraldGlow' : 'bg-cyanElectric'
                      }`}
                    />
                  );
                })}
              </div>

              <div
                className={`font-mono text-xs tracking-[0.22em] uppercase ${
                  status === 'error' ? 'text-amber-300' : 'text-cyanElectric'
                }`}
                aria-live="polite"
              >
                {statusLabel}
              </div>

              {interimTranscript && (
                <p className="mt-3 max-w-md font-display text-lg text-ice">
                  &ldquo;{interimTranscript}&rdquo;
                </p>
              )}

              {errorMsg && (
                <div className="mt-4 flex max-w-md flex-col gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-left text-xs text-amber-100">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>{errorMsg}</span>
                  </div>
                  {lastFailedPrompt && (
                    <div className="flex flex-wrap gap-2 pl-6">
                      <button
                        onClick={() => void processTranscript(lastFailedPrompt)}
                        className="rounded-full border border-cyanElectric/40 bg-cyanElectric/15 px-3 py-1 font-mono text-[10px] uppercase text-cyanElectric transition hover:bg-cyanElectric/25"
                      >
                        Retry /voice
                      </button>
                      <button
                        onClick={handleUseDemoFallback}
                        className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 font-mono text-[10px] uppercase text-amber-100 transition hover:bg-amber-500/25"
                      >
                        Use Simulated Reply
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!sttSupported && !errorMsg && (
                <p className="mt-3 max-w-md text-xs text-dim">
                  Speech recognition is unavailable in this browser. Type a message or choose a sample below to test voice responses.
                </p>
              )}
            </div>

            {/* Right Stage: Live Conversation Transcript */}
            <div className="glass-panel flex min-h-0 flex-col overflow-hidden rounded-3xl lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
                <span className="font-mono text-[10px] tracking-[0.2em] text-cyanElectric uppercase">
                  Live Transcript
                </span>
                <span className="font-mono text-[10px] text-dim">
                  {turns.length} {turns.length === 1 ? 'message' : 'messages'}
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {turns.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-mist">
                    <p className="text-sm">Your conversation with AQUIFER AI will appear here.</p>
                    <p className="mt-1.5 text-xs text-dim">
                      Tap the microphone orb or choose a quick prompt below to start.
                    </p>
                  </div>
                ) : (
                  turns.map((turn) => (
                    <div
                      key={turn.id}
                      className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={
                          turn.role === 'user'
                            ? 'max-w-[85%] rounded-2xl rounded-br-md border border-cyanElectric/35 bg-cyanElectric/15 px-4 py-2.5 text-left text-sm text-ice'
                            : 'max-w-[90%] rounded-2xl rounded-bl-md border border-white/10 bg-abyss/80 px-4 py-3 text-left text-sm leading-relaxed text-ice/95'
                        }
                      >
                        <p className="whitespace-pre-line">{renderSimpleMarkdown(turn.text)}</p>
                        {turn.disclaimer && (
                          <p className="mt-2 border-t border-white/[0.08] pt-1.5 font-mono text-[10px] text-amber-200/85">
                            {turn.disclaimer}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center justify-end gap-2 font-mono text-[9px] text-dim">
                          {turn.role === 'assistant' && turn.isDemo && (
                            <span className="rounded border border-amber-300/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-200 uppercase">
                              Simulated
                            </span>
                          )}
                          <span>{turn.timestamp}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={transcriptEndRef} />
              </div>

              {/* Optional Text Fallback Input */}
              <form
                onSubmit={handleManualSubmit}
                className="flex items-center gap-2 border-t border-white/[0.08] bg-midnight/60 p-3"
              >
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Or type a message to send via /voice..."
                  className="flex-1 bg-transparent px-2 text-xs text-ice placeholder:text-dim outline-none"
                  aria-label="Type message for voice endpoint"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim() || status === 'processing'}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-ice text-midnight transition hover:shadow-[0_0_16px_rgba(34,211,238,0.45)] disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 flex-col items-center gap-3 border-t border-white/[0.08] pt-3.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {SAMPLE_VOICE_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => void processTranscript(p)}
                  disabled={status === 'processing'}
                  className="rounded-full border border-white/15 bg-abyss/70 px-3.5 py-1.5 text-[11px] text-mist transition hover:border-cyanElectric/50 hover:text-cyanElectric disabled:opacity-40"
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {/* Primary Mic / Interrupt button */}
              <button
                onClick={() => {
                  if (status === 'listening') stopListeningOrSpeaking();
                  else void startListening();
                }}
                disabled={status === 'processing' || status === 'requesting-mic' || !sttSupported}
                className="inline-flex items-center gap-2 rounded-full bg-ice px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-midnight uppercase transition hover:shadow-[0_0_30px_rgba(34,211,238,0.45)] disabled:opacity-50"
              >
                {status === 'listening' ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> Stop Mic
                  </>
                ) : status === 'speaking' ? (
                  <>
                    <Mic className="h-3.5 w-3.5" /> Interrupt & Speak
                  </>
                ) : (
                  <>
                    {sttSupported ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    {sttSupported ? 'Speak' : 'Mic Unsupported'}
                  </>
                )}
              </button>

              {/* Stop Speaking button */}
              {status === 'speaking' && (
                <button
                  onClick={stopSpeakingOnly}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-400/45 bg-rose-500/15 px-5 py-2.5 text-xs font-medium tracking-[0.12em] text-rose-100 uppercase transition hover:bg-rose-500/25"
                >
                  <Square className="h-3.5 w-3.5 fill-current" /> Stop Speaking
                </button>
              )}

              {/* Repeat Response button */}
              <button
                onClick={handleRepeat}
                disabled={!lastAssistantText || !ttsSupported || status === 'processing'}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-abyss/80 px-4 py-2.5 text-xs font-medium tracking-[0.12em] text-ice uppercase transition hover:border-cyanElectric/45 hover:text-cyanElectric disabled:opacity-35"
              >
                <RotateCw className="h-3.5 w-3.5" /> Repeat
              </button>

              {/* Mute / Unmute Audio Output */}
              <button
                onClick={toggleMute}
                disabled={!ttsSupported}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-abyss/80 px-4 py-2.5 text-xs font-medium tracking-[0.12em] text-mist uppercase transition hover:border-cyanElectric/45 hover:text-cyanElectric disabled:opacity-35"
                aria-pressed={muted}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5 text-amber-300" /> : <Volume2 className="h-3.5 w-3.5 text-emeraldGlow" />}
                {muted ? 'Muted' : 'Audio On'}
              </button>

              {/* End Session button */}
              <button
                onClick={handleEndSession}
                className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-medium tracking-[0.12em] text-rose-200 uppercase transition hover:bg-rose-500/20"
              >
                <PhoneOff className="h-3.5 w-3.5" /> End Session
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
