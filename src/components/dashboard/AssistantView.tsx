import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, RotateCcw, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { isLiveApiConfigured, sendChatMessage } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { renderSimpleMarkdown } from '../../utils/markdown';
import { getChatSessionId, resetChatSessionId } from '../../utils/session';
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '../../utils/speech';
import type { ChatMessage } from '../../types/aquifer';

const EXAMPLE_PROMPTS = [
  'Summarise groundwater conditions in Al Dhafra.',
  'Which wells need priority monitoring?',
  'Explain the salinity trend.',
  'What happens if groundwater extraction increases?',
];

interface AssistantViewProps {
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onOpenVoiceMode: () => void;
}

export function AssistantView({
  messages,
  onAddMessage,
  onOpenVoiceMode,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [sessionId, setSessionId] = useState(() => getChatSessionId());
  const [statusMeta, setStatusMeta] = useState<{ isDemo: boolean; error?: string }>({
    isDemo: !isLiveApiConfigured(),
  });
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text?: string, skipUserBubble = false) => {
    const prompt = (text ?? input).trim();
    if (!prompt || loading) return;

    setLastPrompt(prompt);
    if (!skipUserBubble) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: prompt,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: 'text',
      };
      onAddMessage(userMsg);
      setInput('');
    }
    setLoading(true);

    const res = await sendChatMessage(prompt);
    setStatusMeta({ isDemo: res.isDemo, error: res.error });

    if (!res.data || res.error) {
      onAddMessage({
        id: `e-${Date.now() + 1}`,
        role: 'assistant',
        content: `Unable to retrieve a live response (${res.error || 'unknown error'}). No simulated answer was substituted.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: 'text',
        isError: true,
      });
      setLoading(false);
      return;
    }

    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      content: res.data.reply,
      sources: res.data.sources,
      disclaimer: res.data.disclaimer,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: 'text',
      isDemo: res.isDemo,
    };
    onAddMessage(aiMsg);
    setLoading(false);

    if (autoSpeak && ttsSupported) {
      speakText(res.data.reply);
    }
  };

  const handleResetSession = () => {
    const next = resetChatSessionId();
    setSessionId(next);
    setLastPrompt(null);
    onAddMessage({
      id: `sys-${Date.now()}`,
      role: 'assistant',
      content: `Started new conversation session (${next.slice(0, 14)}…). Subsequent messages will use fresh backend memory.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: 'text',
      isDemo: !isLiveApiConfigured(),
    });
  };

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[600px] flex-col gap-5">
      <div className="glass-panel flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex h-12 w-12 items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.18, 1], opacity: [0.45, 0.85, 0.45] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-emeraldGlow via-turquoise to-cyanElectric blur-lg"
            />
            <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_30%_30%,#6ee7b7,#0f766e_58%,#040b16)]">
              <Sparkles className="h-5 w-5 text-ice" />
            </div>
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-ice">
              AQUIFER AI Environmental Assistant
            </h1>
            <p className="text-xs text-mist">
              Conversational groundwater insights · Session{' '}
              <span className="font-mono text-cyanElectric">{sessionId.slice(0, 14)}…</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleResetSession}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 font-mono text-[10px] tracking-[0.14em] text-mist uppercase transition hover:border-cyanElectric/45 hover:text-cyanElectric"
            title="Start a new persistent AI session ID"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Session
          </button>
          <button
            onClick={() => {
              if (autoSpeak) stopSpeaking();
              setAutoSpeak((v) => !v);
            }}
            disabled={!ttsSupported}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 font-mono text-[10px] tracking-[0.14em] text-mist uppercase transition hover:border-cyanElectric/45 hover:text-cyanElectric disabled:opacity-40"
            aria-pressed={autoSpeak}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5 text-emeraldGlow" /> : <VolumeX className="h-3.5 w-3.5" />}
            Auto-Speak {autoSpeak ? 'On' : 'Off'}
          </button>

          <button
            onClick={onOpenVoiceMode}
            className="inline-flex items-center gap-2 rounded-full border border-cyanElectric/45 bg-cyanElectric/15 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-cyanElectric uppercase transition hover:bg-cyanElectric/25"
          >
            <Mic className="h-3.5 w-3.5" /> Launch Voice Mode
          </button>
        </div>
      </div>

      <DataStatusPill
        isDemo={statusMeta.isDemo}
        error={statusMeta.error}
        endpointLabel="POST /chat"
        onRetry={lastPrompt && statusMeta.error ? () => void send(lastPrompt, true) : undefined}
      />

      <div className="glass-panel flex-1 overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={
                  msg.role === 'user'
                    ? 'max-w-[82%] rounded-2xl rounded-br-md border border-cyanElectric/35 bg-cyanElectric/15 px-4 py-3 text-sm text-ice'
                    : msg.isError
                    ? 'max-w-[88%] rounded-2xl rounded-bl-md border border-rose-400/35 bg-rose-500/10 px-5 py-4 text-sm leading-relaxed text-rose-100'
                    : 'max-w-[88%] rounded-2xl rounded-bl-md border border-white/10 bg-abyss/80 px-5 py-4 text-sm leading-relaxed text-ice/95'
                }
              >
                <p className="whitespace-pre-line">{renderSimpleMarkdown(msg.content)}</p>
                {msg.disclaimer && (
                  <p className="mt-2 border-t border-white/[0.08] pt-2 font-mono text-[10px] text-amber-200/85">
                    {msg.disclaimer}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src) => (
                        <span
                          key={src}
                          className="rounded-full border border-white/10 bg-midnight/70 px-2 py-0.5 font-mono text-[9px] text-teal-200/80"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 font-mono text-[9px] text-dim">
                    {msg.role === 'assistant' && msg.isDemo && (
                      <span className="rounded border border-amber-300/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-200 uppercase">
                        Simulated
                      </span>
                    )}
                    {msg.mode === 'voice' && <Mic className="h-3 w-3 text-cyanElectric" />}
                    <span>{msg.timestamp}</span>
                    {msg.role === 'assistant' && !msg.isError && ttsSupported && (
                      <button
                        onClick={() => speakText(msg.content)}
                        className="text-mist hover:text-cyanElectric"
                        title="Read response aloud"
                        aria-label="Read response aloud"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-abyss/80 px-4 py-3">
                <span className="h-2 w-2 rounded-full bg-cyanElectric animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-turquoise animate-bounce [animation-delay:150ms]" />
                <span className="h-2 w-2 rounded-full bg-emeraldGlow animate-bounce [animation-delay:300ms]" />
                <span className="ml-2 font-mono text-[10px] tracking-widest text-mist uppercase">
                  Synthesizing
                </span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => void send(p)}
              disabled={loading}
              className="rounded-full border border-white/12 bg-abyss/70 px-3.5 py-1.5 text-xs text-mist transition hover:border-cyanElectric/45 hover:text-cyanElectric disabled:opacity-40"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="glass-panel flex items-center gap-2 rounded-full p-2 pl-5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about wells, salinity (mg/L), contamination screening, or forecasts..."
            className="flex-1 bg-transparent text-sm text-ice placeholder:text-dim outline-none"
            aria-label="Message AQUIFER AI assistant"
          />
          <button
            type="button"
            onClick={onOpenVoiceMode}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-cyanElectric transition hover:bg-cyanElectric/15"
            aria-label="Open voice assistant mode"
          >
            <Mic className="h-4 w-4" />
          </button>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ice text-midnight transition hover:shadow-[0_0_24px_rgba(34,211,238,0.45)] disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
