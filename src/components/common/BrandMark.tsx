import { useId } from 'react';
import { cn } from '../../utils/cn';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function BrandMark({ size = 'md', showText = true, className }: BrandMarkProps) {
  const gradId = useId();
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div className={cn('relative flex items-center justify-center', iconSize)}>
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="55%" stopColor="#14b8a6" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="18" stroke={`url(#${gradId})`} strokeWidth="1.2" strokeOpacity="0.45" />
          <path
            d="M8 21.5C12.5 18 16 25 20 21.5C24 18 27.5 25 32 21.5"
            stroke={`url(#${gradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M10.5 27C14 24.4 17 29.6 20 27C23 24.4 26 29.6 29.5 27"
            stroke="#22d3ee"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          <circle cx="20" cy="12" r="3" fill={`url(#${gradId})`} />
          <path d="M20 15V19.5" stroke={`url(#${gradId})`} strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.85" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm font-semibold tracking-[0.22em] text-ice">
            AQUIFER <span className="text-cyanElectric">AI</span>
          </span>
          {size !== 'sm' && (
            <span className="mt-0.5 whitespace-nowrap font-mono text-[9px] tracking-[0.2em] text-mist/80 uppercase">
              Al Dhafra · Abu Dhabi
            </span>
          )}
        </div>
      )}
    </div>
  );
}
