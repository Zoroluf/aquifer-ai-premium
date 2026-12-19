export function EarthFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-midnight" aria-hidden="true">
      {/* Atmospheric deep-space backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 62% 52%, rgba(20, 184, 166, 0.24) 0%, rgba(6, 21, 38, 0.65) 36%, rgba(2, 6, 13, 1) 70%)',
        }}
      />
      {/* Stylized volumetric planet silhouette */}
      <div className="absolute right-[-12%] top-1/2 h-[640px] w-[640px] -translate-y-1/2 rounded-full border border-cyanElectric/25 bg-[radial-gradient(circle_at_35%_35%,rgba(34,211,238,0.22),rgba(9,29,51,0.92)_52%,rgba(2,6,13,1)_82%)] shadow-[0_0_120px_rgba(20,184,166,0.28),inset_-40px_-40px_100px_rgba(0,0,0,0.9)] lg:right-[4%]">
        {/* Subsurface rings */}
        <div className="absolute inset-[14%] rounded-full border border-emeraldGlow/20" />
        <div className="absolute inset-[28%] rounded-full border border-cyanElectric/15" />
        {/* Illuminated Al Dhafra pulse cluster */}
        <span className="absolute left-[46%] top-[44%] h-3 w-3 rounded-full bg-cyanElectric shadow-[0_0_24px_#22d3ee]" />
        <span className="absolute left-[44%] top-[42%] h-7 w-7 rounded-full border border-cyanElectric/50 animate-ping" />
        <span className="absolute left-[54%] top-[49%] h-2 w-2 rounded-full bg-emeraldGlow shadow-[0_0_18px_#10b981]" />
        <span className="absolute left-[39%] top-[52%] h-2 w-2 rounded-full bg-turquoise shadow-[0_0_18px_#14b8a6]" />
      </div>
    </div>
  );
}
