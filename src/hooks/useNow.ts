import { useEffect, useState } from 'react';

const read = () => {
  const now = new Date();
  return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
};

/** Current weekday and minute of the day, refreshed while the app is open. */
export function useNow() {
  const [now, setNow] = useState(read);
  useEffect(() => {
    const timer = setInterval(
      () =>
        setNow((prev) => {
          const next = read();
          return next.minutes === prev.minutes ? prev : next;
        }),
      10_000,
    );
    return () => clearInterval(timer);
  }, []);
  return now;
}
