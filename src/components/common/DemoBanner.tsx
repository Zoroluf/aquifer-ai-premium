import { Info, Radio } from 'lucide-react';
import { cn } from '../../utils/cn';

interface DemoBannerProps {
  isDemo: boolean;
  error?: string;
  compact?: boolean;
  className?: string;
}

export function DemoBanner({ isDemo, error, compact = false, className }: DemoBannerProps) {
  if (!isDemo && !error) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-emerald-200 uppercase',
          className,
        )}
      >
        <Radio className="h-3 w-3 animate-pulse" />
        Live Proxy Connected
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
        {compact ? 'SIMULATED DEMO DATA' : 'DEMONSTRATION DATA — Synthetic signals for preview; not live environmental measurements.'}
      </span>
      {error && !compact && (
        <span className="hidden xl:inline text-amber-200/70">({error})</span>
      )}
    </div>
  );
}
