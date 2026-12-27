import { describe, expect, it } from 'vitest';
import type { Block } from '../types';
import {
  findConflict,
  firstFreeSlot,
  freeGaps,
  maxDuration,
  nearestFreeStart,
  orderedDays,
  stepStart,
  visibleRange,
} from './schedule';
import { defaultSettings } from './storage';

const range = { start: 360, end: 1320 };
const block = (
  id: string,
  day: number,
  start: number,
  duration: number,
): Block => ({
  id,
  activityId: 'a',
  day,
  start,
  duration,
  note: '',
});

describe('schedule', () => {
  const blocks = [block('a', 1, 540, 60), block('b', 1, 630, 60)];

  it('treats touching blocks as free of conflict', () => {
    expect(
      findConflict(blocks, { day: 1, start: 600, duration: 30 }),
    ).toBeUndefined();
    expect(findConflict(blocks, { day: 1, start: 600, duration: 35 })?.id).toBe(
      'b',
    );
    expect(
      findConflict(blocks, { day: 2, start: 540, duration: 60 }),
    ).toBeUndefined();
    expect(
      findConflict(blocks, { day: 1, start: 545, duration: 60 }, 'a'),
    ).toBeUndefined();
  });

  it('lists gaps in order', () => {
    expect(freeGaps(blocks, 1, range)).toEqual([
      { start: 360, end: 540 },
      { start: 600, end: 630 },
      { start: 690, end: 1320 },
    ]);
  });

  it('slides a drop to the closest opening that fits', () => {
    expect(
      nearestFreeStart(blocks, { day: 1, start: 610, duration: 30 }, range),
    ).toBe(600);
    expect(
      nearestFreeStart(blocks, { day: 1, start: 610, duration: 60 }, range),
    ).toBe(690);
    expect(
      nearestFreeStart(blocks, { day: 1, start: 0, duration: 2000 }, range),
    ).toBeNull();
  });

  it('finds the first slot from a moment and wraps round the week', () => {
    const days = orderedDays(1);
    expect(
      firstFreeSlot(blocks, 60, range, days, { day: 1, start: 550 }),
    ).toEqual({
      day: 1,
      start: 690,
      duration: 60,
    });
    expect(
      firstFreeSlot(blocks, 60, range, days, { day: 0, start: 1300 }),
    ).toEqual({
      day: 1,
      start: 360,
      duration: 60,
    });
    const onlyEarly = days.flatMap((d) =>
      d === 0 ? [block('z', 0, 480, 840)] : [block(`f${d}`, d, 360, 960)],
    );
    expect(
      firstFreeSlot(onlyEarly, 60, range, days, { day: 0, start: 900 })?.start,
    ).toBe(360);
  });

  it('hops over neighbours when stepped', () => {
    expect(stepStart(blocks, blocks[0], 1, range)).toBe(545);
    const flush = block('a', 1, 570, 60); // touching "b"
    expect(stepStart([flush, blocks[1]], flush, 1, range)).toBe(690);
    expect(stepStart(blocks, blocks[0], -1, range)).toBe(535);
    expect(
      stepStart([block('x', 1, 360, 60)], block('x', 1, 360, 60), -1, range),
    ).toBeNull();
  });

  it('limits growth to the next block or end of day', () => {
    expect(maxDuration(blocks, blocks[0], range, 'a')).toBe(90);
    expect(maxDuration(blocks, blocks[1], range, 'b')).toBe(690);
  });

  it('widens the visible hours rather than hiding blocks', () => {
    expect(visibleRange(defaultSettings, [block('x', 0, 310, 60)])).toEqual({
      start: 300,
      end: 1320,
    });
  });
});
