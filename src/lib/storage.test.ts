import { describe, expect, it } from 'vitest';
import { convertLegacy, parsePlan } from './storage';

const yoga = {
  id: 1,
  title: 'Yoga',
  desc: '',
  address: 'Home',
  minutes: 45,
  color: 'green',
};

describe('parsePlan', () => {
  it('rejects anything that is not a plan', () => {
    expect(parsePlan(null)).toBeNull();
    expect(parsePlan({ activities: 'nope' })).toBeNull();
  });

  it('drops orphaned, out-of-range and overlapping blocks', () => {
    const base = {
      activityId: '1',
      day: 1,
      start: 540,
      duration: 60,
      note: '',
    };
    const plan = parsePlan({
      activities: [yoga],
      blocks: [
        { ...base, id: 'ok' },
        { ...base, id: 'overlap', start: 570 },
        { ...base, id: 'orphan', day: 2, activityId: '9' },
        { ...base, id: 'late', day: 3, start: 1410 },
        { ...base, id: 'badday', day: 7 },
      ],
    });
    expect(plan?.blocks.map((b) => b.id)).toEqual(['ok']);
  });
});

describe('convertLegacy', () => {
  it('turns grid rows into times and restores deleted activities', () => {
    const plan = convertLegacy([yoga], {
      layouts: [
        { i: 'x', x: 2, y: 12, w: 1, h: 9 },
        { i: 'y', x: 3, y: 0, w: 1, h: 6 },
      ],
      items: {
        x: { title: 'Yoga', activity: yoga, remark: 'bring mat' },
        y: { title: 'Gone', activity: { ...yoga, id: 7, title: 'Gone' } },
      },
    });
    expect(plan?.activities.map((a) => a.title)).toEqual(['Yoga', 'Gone']);
    expect(plan?.activities[0].place).toBe('Home');
    expect(plan?.blocks[0]).toMatchObject({
      activityId: '1',
      day: 2,
      start: 420,
      duration: 45,
      note: 'bring mat',
    });
    expect(plan?.blocks[1]).toMatchObject({
      activityId: '7',
      day: 3,
      start: 360,
      duration: 30,
    });
  });
});
