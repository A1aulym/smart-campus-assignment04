export function minutesToClock(minutes: number): string {
  const m = Math.max(0, Math.min(1440, Math.round(minutes)));
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

// True only for input strings that name a whole number of minutes inside
// the day, so live previews never render for invalid or out-of-range values.
export function isValidMinuteInput(str: string): boolean {
  if (!/^\d+$/.test(str.trim())) return false;
  const value = Number(str);
  return value >= 0 && value <= 1440;
}
