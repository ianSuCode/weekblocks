import type { Block, Placement, Range, Settings } from '../types';

/** Everything on the grid snaps to this many minutes. */
export const STEP = 5;
export const DAY_MINUTES = 24 * 60;

export const snap = (minutes: number, step = STEP) =>
  Math.round(minutes / step) * step;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Day indexes in display order. */
export const orderedDays = (weekStart: number) =>
  Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7);

/**
 * The hours to draw. Grows past the user's setting when a block sits outside
 * it, so narrowing the hours can never hide something that is scheduled.
 */
export function visibleRange(settings: Settings, blocks: Block[]): Range {
  let start = settings.startHour * 60;
  let end = settings.endHour * 60;
  for (const b of blocks) {
    start = Math.min(start, Math.floor(b.start / 60) * 60);
    end = Math.max(end, Math.ceil((b.start + b.duration) / 60) * 60);
  }
  return { start, end };
}

export function findConflict(
  blocks: Block[],
  p: Placement,
  ignoreId?: string,
): Block | undefined {
  return blocks.find(
    (b) =>
      b.id !== ignoreId &&
      b.day === p.day &&
      b.start < p.start + p.duration &&
      p.start < b.start + b.duration,
  );
}

/** Unoccupied spans of a day, earliest first. */
export function freeGaps(
  blocks: Block[],
  day: number,
  range: Range,
  ignoreId?: string,
): Range[] {
  const gaps: Range[] = [];
  let cursor = range.start;
  const taken = blocks
    .filter((b) => b.day === day && b.id !== ignoreId)
    .sort((a, b) => a.start - b.start);
  for (const b of taken) {
    const end = Math.min(b.start, range.end);
    if (end > cursor) gaps.push({ start: cursor, end });
    cursor = Math.max(cursor, b.start + b.duration);
  }
  if (cursor < range.end) gaps.push({ start: cursor, end: range.end });
  return gaps;
}

/** The free start time closest to `desired`, or null if the day is too full. */
export function nearestFreeStart(
  blocks: Block[],
  want: Placement,
  range: Range,
  ignoreId?: string,
): number | null {
  let best: number | null = null;
  for (const gap of freeGaps(blocks, want.day, range, ignoreId)) {
    if (gap.end - gap.start < want.duration) continue;
    const start = clamp(want.start, gap.start, gap.end - want.duration);
    if (
      best === null ||
      Math.abs(start - want.start) < Math.abs(best - want.start)
    ) {
      best = start;
    }
  }
  return best;
}

/** First opening at or after `from`, wrapping round the week. */
export function firstFreeSlot(
  blocks: Block[],
  duration: number,
  range: Range,
  days: number[],
  from: { day: number; start: number },
): Placement | null {
  const offset = Math.max(0, days.indexOf(from.day));
  const order = [...days.slice(offset), ...days.slice(0, offset)];
  const search = (day: number, earliest: number): Placement | null => {
    for (const gap of freeGaps(blocks, day, range)) {
      const start = Math.max(gap.start, earliest);
      if (start + duration <= gap.end) return { day, start, duration };
    }
    return null;
  };
  for (const day of order) {
    const hit = search(day, day === from.day ? from.start : range.start);
    if (hit) return hit;
  }
  return search(from.day, range.start);
}

/** Next free start one step up or down, hopping over blocks in the way. */
export function stepStart(
  blocks: Block[],
  block: Block,
  direction: -1 | 1,
  range: Range,
): number | null {
  const options = freeGaps(blocks, block.day, range, block.id)
    .filter((g) => g.end - g.start >= block.duration)
    .map((g) =>
      clamp(block.start + direction * STEP, g.start, g.end - block.duration),
    )
    .filter((s) => (s - block.start) * direction > 0);
  if (options.length === 0) return null;
  return direction === 1 ? Math.min(...options) : Math.max(...options);
}

/** Longest a block may grow before it hits the next one or the end of the day. */
export function maxDuration(
  blocks: Block[],
  p: Pick<Placement, 'day' | 'start'>,
  range: Range,
  ignoreId?: string,
): number {
  const next = blocks
    .filter((b) => b.id !== ignoreId && b.day === p.day && b.start >= p.start)
    .reduce((min, b) => Math.min(min, b.start), range.end);
  return next - p.start;
}

export const totalMinutes = (blocks: Block[]) =>
  blocks.reduce((sum, b) => sum + b.duration, 0);
