import { createElement, type ReactNode } from 'react';

/**
 * Safely renders lightweight inline markdown (**bold**) as React nodes
 * without dangerouslySetInnerHTML so LLM output stays XSS-safe and clean.
 */
export function renderSimpleMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return createElement(
        'strong',
        { key: idx, className: 'font-semibold text-ice' },
        part.slice(2, -2),
      );
    }
    return part;
  });
}
