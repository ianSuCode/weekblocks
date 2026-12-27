import type { Activity } from './types';

// Sample activities shown the first time the app is opened.
export const defaultActivities: Activity[] = [
  {
    id: 1,
    title: 'Morning Yoga',
    desc: 'Start the day with gentle stretching and meditation',
    address: 'Home Studio',
    minutes: 45,
    color: 'green',
  },
  {
    id: 2,
    title: 'Team Meeting',
    desc: 'Weekly sync with the development team',
    address: 'Conference Room B',
    minutes: 60,
    color: 'blue',
  },
  {
    id: 3,
    title: 'Lunch Break',
    desc: 'Lunch with colleagues',
    address: 'Cafe Downtown',
    minutes: 30,
    color: 'purple',
  },
  {
    id: 4,
    title: 'Project Review',
    desc: 'Review the progress of the current project',
    address: 'Office',
    minutes: 90,
    color: 'yellow',
  },
  {
    id: 5,
    title: 'Evening Walk',
    desc: 'Relaxing walk in the park',
    address: 'Central Park',
    minutes: 120,
    color: 'red',
  },
];
