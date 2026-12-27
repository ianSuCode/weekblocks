export const COLORS = [
  'green',
  'blue',
  'red',
  'yellow',
  'purple',
  'gray',
] as const;
export type Color = (typeof COLORS)[number];

/** A reusable building block, e.g. "Morning Yoga, 45 min". */
export interface Activity {
  id: string;
  title: string;
  desc: string;
  place: string;
  /** Default length when placed on the week. */
  minutes: number;
  color: Color;
}

/** Where something sits in the week. Times are minutes from midnight. */
export interface Placement {
  /** 0 = Sunday … 6 = Saturday, whatever day the week is displayed from. */
  day: number;
  start: number;
  duration: number;
}

/** One activity placed on the week. */
export interface Block extends Placement {
  id: string;
  activityId: string;
  note: string;
}

export interface Plan {
  activities: Activity[];
  blocks: Block[];
}

export interface Settings {
  weekStart: 0 | 1;
  /** Hours shown on the grid, 0–24. */
  startHour: number;
  endHour: number;
  clock: '24h' | '12h';
}

/** A span of minutes from midnight; `end` is exclusive. */
export interface Range {
  start: number;
  end: number;
}
