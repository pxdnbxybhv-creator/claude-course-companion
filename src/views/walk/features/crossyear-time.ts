// The 2026/2027 celebration follows Beijing time, not the visitor's local time zone.
export const CROSSYEAR_ZERO = Date.UTC(2026, 11, 31, 16);
export const CROSSYEAR_START = CROSSYEAR_ZERO - 86_400_000;
export const CROSSYEAR_END = CROSSYEAR_ZERO + 86_400_000;
export const inCrossyear = (now: number) => now >= CROSSYEAR_START && now < CROSSYEAR_END;
export function countdown(now: number): string {
  const s = Math.max(0, Math.ceil((CROSSYEAR_ZERO - now) / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
}
/** A crossing is only live if this world actually witnessed zero, not on a later reload. */
export function crossedZero(before: number, now: number): boolean {
  return before < CROSSYEAR_ZERO && now >= CROSSYEAR_ZERO && now < CROSSYEAR_END;
}
