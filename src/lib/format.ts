import type { Placement, Settings } from '../types';

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export const shortDay = (day: number) => DAY_NAMES[day].slice(0, 3);

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(minutes: number, clock: Settings['clock']): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (clock === '24h') return `${pad(h)}:${pad(m)}`;
  const suffix = h % 24 < 12 ? 'am' : 'pm';
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''}${suffix}`;
}

export const formatRange = (
  p: Pick<Placement, 'start' | 'duration'>,
  clock: Settings['clock'],
) => `${formatTime(p.start, clock)}–${formatTime(p.start + p.duration, clock)}`;

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Value for <input type="time">. */
export const toTimeInput = (minutes: number) => formatTime(minutes, '24h');

export function fromTimeInput(value: string): number | null {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
