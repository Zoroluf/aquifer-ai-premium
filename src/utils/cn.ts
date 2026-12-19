import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel } from '../types/aquifer';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number | undefined, decimals = 0): string {
  if (n === undefined || !Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSigned(n: number | undefined, decimals = 2, unit = ''): string {
  if (n === undefined || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(decimals)}${unit ? ` ${unit}` : ''}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getRiskColors(level?: RiskLevel | 'unknown') {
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
      return {
        text: 'text-emerald-300',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-400/35',
        dot: '#10b981',
      };
    default:
      return {
        text: 'text-mist',
        bg: 'bg-white/[0.06]',
        border: 'border-white/15',
        dot: '#94b0c4',
      };
  }
}
