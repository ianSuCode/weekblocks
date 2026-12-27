import type { Activity } from '../types';

/** Shown the first time the app is opened. */
export const sampleActivities: Activity[] = [
  {
    id: 'yoga',
    title: 'Morning Yoga',
    desc: 'Gentle stretching and meditation',
    place: 'Home',
    minutes: 45,
    color: 'green',
  },
  {
    id: 'meeting',
    title: 'Team Meeting',
    desc: 'Weekly sync with the development team',
    place: 'Conference Room B',
    minutes: 60,
    color: 'blue',
  },
  {
    id: 'lunch',
    title: 'Lunch Break',
    desc: '',
    place: 'Cafe Downtown',
    minutes: 30,
    color: 'yellow',
  },
  {
    id: 'review',
    title: 'Project Review',
    desc: 'Go over progress on the current project',
    place: 'Office',
    minutes: 90,
    color: 'purple',
  },
  {
    id: 'walk',
    title: 'Evening Walk',
    desc: '',
    place: 'Central Park',
    minutes: 60,
    color: 'red',
  },
];
