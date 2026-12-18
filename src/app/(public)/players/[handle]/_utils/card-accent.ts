/** Card tier colour; the number is always shown, so colour is never the only cue. */
export function cardAccent(overall: number | null | undefined): string {
  if (!overall) return "#38BDF8";
  if (overall >= 8.5) return "#FACC15";
  if (overall >= 6.5) return "#7CFF4F";
  return "#38BDF8";
}
