import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getRiskColors(level: 'low' | 'moderate' | 'high' | 'critical') {
  switch (level) {
    case 'critical':
      return {
        text: 'text-rose-300',
        bg: 'bg-rose-500/15',
        border: 'border-rose-400/35',
        dot: '#f43f5e',
      };
    case 'high':
      return {
        text: 'text-amber-300',
        bg: 'bg-amber-500/15',
        border: 'border-amber-400/35',
        dot: '#f59e0b',
      };
    case 'moderate':
      return {
        text: 'text-cyan-200',
        bg: 'bg-cyan-500/15',
        border: 'border-cyan-400/35',
        dot: '#22d3ee',
      };
    case 'low':
    default:
      return {
        text: 'text-emerald-300',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-400/35',
        dot: '#10b981',
      };
  }
}
