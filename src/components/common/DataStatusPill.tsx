import { Info, Radio, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';

interface DataStatusPillProps {
  isDemo: boolean;
  error?: string;
  endpointLabel?: string;
  onRetry?: () => void;
  className?: string;
}

export function DataStatusPill({
  isDemo,
  error,
  endpointLabel,
  onRetry,
  className,
}: DataStatusPillProps) {
  if (!isDemo && !error) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-emerald-200 uppercase',
          className,
        )}
      >
        <Radio className="h-3 w-3 animate-pulse" />
        <span>Live{endpointLabel ? ` · ${endpointLabel}` : ''}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300/25 bg-amber-500/10 px-3 py-1.5 font-mono text-[10px] tracking-wide text-amber-100',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span className="uppercase">
        Simulated Fallback{endpointLabel ? ` (${endpointLabel})` : ''}
      </span>
      {error && <span className="text-amber-200/80 normal-case">— {error}</span>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-amber-300/35 px-2.5 py-0.5 text-[9px] uppercase text-amber-100 transition hover:bg-amber-400/20"
        >
          <RefreshCw className="h-2.5 w-2.5" />
          Retry
        </button>
      )}
    </div>
  );
}
