import { AlertTriangle, Info, Radio, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';

interface DemoBannerProps {
  isDemo: boolean;
  error?: string;
  compact?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function DemoBanner({
  isDemo,
  error,
  compact = false,
  onRetry,
  className,
}: DemoBannerProps) {
  if (error) {
    return (
      <div
        className={cn(
          'flex flex-wrap items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/10 px-3 py-1 text-[11px] text-rose-100',
          compact && 'py-1 px-2.5 text-[10px]',
          className,
        )}
        role="alert"
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
        <span className="font-mono tracking-wide truncate max-w-[320px] sm:max-w-[520px]">
          {compact ? 'BACKEND ERROR' : `LIVE ERROR — ${error}`}
        </span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-full border border-rose-300/35 px-2 py-0.5 font-mono text-[9px] uppercase text-rose-100 hover:bg-rose-400/20"
          >
            <RefreshCw className="h-2.5 w-2.5" /> Retry
          </button>
        )}
      </div>
    );
  }

  if (!isDemo) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-emerald-200 uppercase',
          className,
        )}
      >
        <Radio className="h-3 w-3 animate-pulse" />
        {compact ? 'LIVE API' : 'Live n8n Backend · Data may be SIMULATED'}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-full border border-amber-300/25 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-100/90',
        compact && 'py-1 px-2.5 text-[10px]',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span className="font-mono tracking-wide">
        {compact ? 'SIMULATED DEMO' : 'SIMULATED DEMO DATA — Not live or verified field measurements.'}
      </span>
    </div>
  );
}
