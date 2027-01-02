export interface ScoreDigit {
  key: number;
  /** Previous digit, only when it changed. */
  from?: string;
  to: string;
}

const DIGIT = /\d/u;

/**
 * Pairs digits by order of their number from the left and by place value from
 * the right, so "9 / 14" to "10 / 14" keeps the capacity still.
 */
export function scoreDigits(before: string, now: string): ScoreDigit[] {
  const previous = before.match(/\d+/gu) ?? [];
  let run = -1;
  return Array.from(now, (to, key) => {
    if (!DIGIT.test(to)) return { key, to };
    if (key === 0 || !DIGIT.test(now[key - 1])) run++;
    let end = key;
    while (end < now.length && DIGIT.test(now[end])) end++;
    const from = previous[run]?.at(-(end - key)) ?? "0";
    return from === to ? { key, to } : { key, from, to };
  });
}
