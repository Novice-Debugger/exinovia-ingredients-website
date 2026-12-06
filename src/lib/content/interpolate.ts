/**
 * Replaces `{token}` placeholders in content copy. Unknown tokens are left as-is so mistakes are
 * visible on the page. Pure; safe for client components.
 */
export type ContentTokens = Record<string, string | number>;

export function interpolate(template: string, tokens: ContentTokens): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in tokens ? String(tokens[key]) : match,
  );
}

/** Rounds down to a friendly "N+" figure so copy stays true as products are added or removed. */
export function roundDownForDisplay(count: number): number {
  if (count < 20) return count;
  const step = count < 200 ? 10 : 50;
  return Math.floor(count / step) * step;
}
