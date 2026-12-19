export function LoadingState({ label = 'Synchronizing aquifer telemetry...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-mist" role="status">
      <div className="relative h-11 w-11">
        <div className="absolute inset-0 rounded-full border border-cyanElectric/20" />
        <div className="absolute inset-0 animate-spin rounded-full border-t-2 border-cyanElectric" />
        <div className="absolute inset-2.5 rounded-full bg-emeraldGlow/20 animate-pulse" />
      </div>
      <p className="font-mono text-xs tracking-[0.2em] uppercase text-mist/80">{label}</p>
    </div>
  );
}
