import { createContext } from 'react';

export interface AppSettings {
  dayHourCount: number;
  startHour: number;
  daysOfWeek: string[];
  minuteStep: number;
  colorMap: Record<string, string>;
}

const AppContext = createContext<AppSettings>({
  dayHourCount: 0,
  startHour: 0,
  daysOfWeek: [],
  minuteStep: 0,
  colorMap: {},
});

export default AppContext;
