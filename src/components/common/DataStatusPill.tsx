import { AlertTriangle, Info, Radio, RefreshCw } from 'lucide-react';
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
  if (error) {
    return (
      <div
        className={cn(
          'flex flex-wrap items-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/10 px-3 py-1.5 font-mono text-[10px] tracking-wide text-rose-100',
          className,
        )}
        role="alert"
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
        <span className="uppercase">
          Unavailable{endpointLabel ? ` (${endpointLabel})` : ''}
        </span>
        <span className="text-rose-200/85 normal-case">— {error}</span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-rose-300/35 px-2.5 py-0.5 text-[9px] uppercase text-rose-100 transition hover:bg-rose-400/20"
          >
            <RefreshCw className="h-2.5 w-2.5" />
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!isDemo) {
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
        'inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-300/25 bg-amber-500/10 px-3 py-1 font-mono text-[10px] tracking-wide text-amber-100',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span className="uppercase">
        Demo Mode · Simulated{endpointLabel ? ` (${endpointLabel})` : ''}
      </span>
    </div>
  );
}
