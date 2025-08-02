import { createContext } from 'react';

export default createContext({
  dayHourCount: 0,
  startHour: 0,
  daysOfWeek: [] as string[],
  minuteStep: 0,
  colorMap: {} as Record<string, string>,
});
