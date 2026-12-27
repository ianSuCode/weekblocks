import { type Layout } from 'react-grid-layout';

export interface Activity {
  id: number; // -1 means creating a new activity
  title: string;
  desc: string;
  address: string;
  minutes: number;
  color: string;
}

export interface ScheduleItem {
  title: string;
  activity: Activity;
  remark?: string;
}

export interface ScheduleState {
  layouts: Layout[];
  items: Record<string, ScheduleItem>;
}
