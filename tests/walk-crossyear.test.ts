import { describe, expect, it } from 'vitest';
import { CROSSYEAR_ZERO, CROSSYEAR_START, CROSSYEAR_END, countdown, crossedZero, inCrossyear } from '../src/views/walk/features/crossyear-time';
import { festivalsOn } from '../src/views/walk/features/calendar';
import { ROWS, PORTRAIT_ROWS, WAVES, WISHES } from '../src/views/walk/features/crossyear';
import { CHARACTERS } from '../src/data/characters';
import { FACTORIES } from '../src/views/walk/characters';
describe('2027 special gathering', () => {
  it('uses Beijing midnight, independent of host time zone', () => {
    expect(new Date(CROSSYEAR_ZERO).toISOString()).toBe('2026-12-31T16:00:00.000Z');
    expect(inCrossyear(CROSSYEAR_START - 1)).toBe(false);
    expect(inCrossyear(CROSSYEAR_START)).toBe(true);
    expect(inCrossyear(CROSSYEAR_END - 1)).toBe(true);
    expect(inCrossyear(CROSSYEAR_END)).toBe(false);
    expect(countdown(CROSSYEAR_ZERO - 7_201_001)).toBe('02:00:02');
    expect(countdown(CROSSYEAR_ZERO - 1)).toBe('00:00:01');
    expect(countdown(CROSSYEAR_ZERO + 1)).toBe('00:00:00');
  });
  it('does not run old generic New Year popup during the special', () => {
    expect(festivalsOn(new Date(CROSSYEAR_ZERO - 1))).toContain('crossyear');
    expect(festivalsOn(new Date(CROSSYEAR_ZERO + 1))).not.toContain('newyear');
    expect(festivalsOn(new Date(CROSSYEAR_END))).not.toContain('crossyear');
  });
  it('recognises actual zero only once per monotonic crossing; not on a later reload', () => {
    expect(crossedZero(CROSSYEAR_ZERO - 1, CROSSYEAR_ZERO)).toBe(true);
    expect(crossedZero(CROSSYEAR_ZERO, CROSSYEAR_ZERO + 1000)).toBe(false);
    expect(crossedZero(CROSSYEAR_ZERO - 1, CROSSYEAR_END)).toBe(false);
    expect(crossedZero(CROSSYEAR_ZERO + 1, CROSSYEAR_ZERO - 1)).toBe(false);
  });
  it('includes every original cast member exactly once and personal bilingual wishes', () => {
    const ids=CHARACTERS.map(c=>c.id).sort();
    expect(ROWS.flat().sort()).toEqual(ids);
    expect(PORTRAIT_ROWS.flat().sort()).toEqual(ids);
    expect(WAVES.flat().sort()).toEqual(ids);
    expect(Object.keys(WISHES).sort()).toEqual(ids);
    expect(Object.keys(FACTORIES).sort()).toEqual(ids);
    for (const id of ids) expect(WISHES[id].every(s=>s.length>0)).toBe(true);
  });
});
