import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Signal Unavailable',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-rose-400/30 bg-rose-500/10 text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-medium text-ice">{title}</h3>
      <p className="max-w-md text-sm text-mist">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-2 rounded-full border border-cyanElectric/30 bg-cyanElectric/10 px-4 py-2 text-xs font-medium tracking-wider text-cyanElectric uppercase transition hover:bg-cyanElectric/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Request
        </button>
      )}
    </div>
  );
}
