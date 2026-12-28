const placeholderPatterns = ['ink-dots', 'paper-lines', 'gray-grid', 'ink-lines', 'paper-dots', 'gray-lines'] as const;

export type PlaceholderPattern = (typeof placeholderPatterns)[number];

export function pickPlaceholderPattern(slug: string): PlaceholderPattern {
  const slugHash = [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return placeholderPatterns[slugHash % placeholderPatterns.length];
}
