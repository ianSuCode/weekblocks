import {
  COLORS,
  type Activity,
  type Block,
  type Color,
  type Plan,
  type Settings,
} from '../types';
import { DAY_MINUTES, STEP, clamp, findConflict, snap } from './schedule';
import { sampleActivities } from './samples';

const PLAN_KEY = 'weekblocks:plan';
const SETTINGS_KEY = 'weekblocks:settings';

export const defaultSettings: Settings = {
  weekStart: 1,
  startHour: 6,
  endHour: 22,
  clock: '24h',
};

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): Dict[] => (Array.isArray(v) ? v.filter(isDict) : []);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const number = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

function parseActivity(raw: Dict): Activity {
  return {
    id: String(raw.id),
    title: text(raw.title) || 'Untitled',
    desc: text(raw.desc),
    place: text(raw.place) || text(raw.address), // "address" in the old app
    minutes: clamp(snap(number(raw.minutes, 30)), STEP, DAY_MINUTES),
    color: COLORS.includes(raw.color as Color) ? (raw.color as Color) : 'gray',
  };
}

/** Drops blocks that are off the grid, orphaned or overlapping. */
function keepValid(activities: Activity[], blocks: Block[]): Block[] {
  const known = new Set(activities.map((a) => a.id));
  return blocks.reduce<Block[]>((kept, b) => {
    const ok =
      known.has(b.activityId) &&
      Number.isInteger(b.day) &&
      b.day >= 0 &&
      b.day <= 6 &&
      b.start >= 0 &&
      b.duration >= STEP &&
      b.start + b.duration <= DAY_MINUTES &&
      !findConflict(kept, b);
    return ok ? [...kept, b] : kept;
  }, []);
}

export function parsePlan(raw: unknown): Plan | null {
  if (!isDict(raw) || !Array.isArray(raw.activities)) return null;
  const activities = list(raw.activities).map(parseActivity);
  const blocks = list(raw.blocks).map((b) => ({
    id: String(b.id),
    activityId: String(b.activityId),
    day: number(b.day, -1),
    start: snap(number(b.start, -1)),
    duration: snap(number(b.duration, 0)),
    note: text(b.note),
  }));
  return { activities, blocks: keepValid(activities, blocks) };
}

/**
 * Converts data saved by the previous app (weekly-schedule), which stored grid
 * rows: 5 minutes each, counted from 6 AM, with Sunday as column 0.
 */
export function convertLegacy(
  rawActivities: unknown,
  rawSchedule: unknown,
): Plan | null {
  if (!Array.isArray(rawActivities)) return null;
  const activities = list(rawActivities).map(parseActivity);
  const blocks: Block[] = [];
  if (isDict(rawSchedule)) {
    const items = isDict(rawSchedule.items) ? rawSchedule.items : {};
    for (const layout of list(rawSchedule.layouts)) {
      const item = items[String(layout.i)];
      if (!isDict(item) || !isDict(item.activity)) continue;
      // The old app kept scheduled items after their activity was deleted.
      const activity = parseActivity(item.activity);
      if (!activities.some((a) => a.id === activity.id)) {
        activities.push(activity);
      }
      blocks.push({
        id: String(layout.i),
        activityId: activity.id,
        day: number(layout.x, -1),
        start: 6 * 60 + number(layout.y, -1000) * 5,
        duration: number(layout.h, 0) * 5,
        note: text(item.remark),
      });
    }
  }
  return { activities, blocks: keepValid(activities, blocks) };
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null; // unreadable or unavailable storage
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or disabled: the app keeps working in memory.
  }
}

export const loadPlan = (): Plan =>
  parsePlan(read(PLAN_KEY)) ??
  convertLegacy(
    read('weekly-schedule:activities'),
    read('weekly-schedule:schedule'),
  ) ?? { activities: sampleActivities, blocks: [] };

export const savePlan = (plan: Plan) => write(PLAN_KEY, plan);

export function loadSettings(): Settings {
  const raw = read(SETTINGS_KEY);
  if (!isDict(raw)) return defaultSettings;
  const startHour = clamp(Math.floor(number(raw.startHour, 6)), 0, 23);
  return {
    weekStart: raw.weekStart === 0 ? 0 : 1,
    startHour,
    endHour: clamp(Math.floor(number(raw.endHour, 22)), startHour + 1, 24),
    clock: raw.clock === '12h' ? '12h' : '24h',
  };
}

export const saveSettings = (settings: Settings) =>
  write(SETTINGS_KEY, settings);
