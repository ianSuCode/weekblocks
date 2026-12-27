import React, { useEffect, useState, useContext, useRef } from 'react';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import AppContext from '../context/app-context';
import type { Activity, ScheduleState } from '../types';
import { WidthProvider, Responsive, type Layout } from 'react-grid-layout';

const ResponsiveGridLayout = WidthProvider(Responsive);

const HEADER_SIZE = 30; // px for the day header row and the hour column

interface WeeklyScheduleProps {
  schedule: ScheduleState;
  activities: Activity[];
  onLayoutChange: (layouts: Layout[]) => void;
  onRemoveItem: (id: string) => void;
}

const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({
  schedule,
  activities,
  onLayoutChange,
  onRemoveItem,
}) => {
  const { dayHourCount, startHour, daysOfWeek, minuteStep, colorMap } =
    useContext(AppContext);
  const dayCount = daysOfWeek.length;
  const hoursOfDay = Array.from({ length: dayHourCount }, (_, i) =>
    `${i + startHour}`.padStart(2, '0')
  );
  const hourMinuteStepCount = 60 / minuteStep;
  const gridLayoutRowCount = dayHourCount * hourMinuteStepCount;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState({ width: 0, height: 0, step: 0 });
  const isReady = cellSize.width > 0 && cellSize.step > 0;

  // Recalculate cell sizes whenever the container size changes
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const updateDimensions = (rect: { height: number; width: number }) => {
      const cellWidth = Math.floor((rect.width - HEADER_SIZE) / dayCount) - 1;
      const cellStep = Math.floor(
        (rect.height - HEADER_SIZE) / dayHourCount / hourMinuteStepCount
      );
      setCellSize({
        width: cellWidth,
        height: cellStep * hourMinuteStepCount,
        step: cellStep,
      });
    };

    const resizeObserver = new ResizeObserver((entries) =>
      updateDimensions(entries[0].contentRect)
    );
    resizeObserver.observe(wrapper);
    return () => resizeObserver.disconnect();
  }, [dayCount, dayHourCount, hourMinuteStepCount]);

  // Show the latest title and color if the activity was edited after it was scheduled
  const activityById = new Map(activities.map((a) => [a.id, a]));
  const getItemView = (id: string) => {
    const item = schedule.items[id];
    if (!item) return null;
    const current = activityById.get(item.activity.id);
    return {
      title: current?.title ?? item.title,
      color: current?.color ?? item.activity.color,
    };
  };

  return (
    <div className="weekly-schedule-wrapper" ref={wrapperRef}>
      <div
        className={`weekly-schedule ${isReady ? 'visible' : ''}`}
        style={{
          gridTemplateColumns: `${HEADER_SIZE}px repeat(${dayCount}, ${cellSize.width}px)`,
          gridTemplateRows: `${HEADER_SIZE}px repeat(${dayHourCount}, ${cellSize.height}px)`,
        }}
      >
        <div></div>
        {daysOfWeek.map((day) => (
          <div key={day} className="day-header">
            {day}
          </div>
        ))}

        {hoursOfDay.map((hour) => (
          <div key={hour}>{hour}</div>
        ))}
        <div
          className="content-cell"
          style={{
            gridArea: `2 / 2 / ${dayHourCount + 2} / ${dayCount + 2}`,
          }}
        >
          {isReady && (
            <ResponsiveGridLayout
              className="layout"
              cols={{ lg: dayCount }}
              breakpoints={{ lg: 0 }}
              rowHeight={cellSize.step}
              compactType={null}
              preventCollision={true}
              resizeHandles={['s']}
              margin={[0, 0]}
              containerPadding={[0, 0]}
              style={{ width: '100%', height: '100%' }}
              maxRows={gridLayoutRowCount}
              layouts={{ lg: schedule.layouts }}
              onLayoutChange={onLayoutChange}
            >
              {schedule.layouts.map((it) => {
                const view = getItemView(it.i);
                return (
                  <div
                    key={it.i}
                    className={`${
                      (view && colorMap[view.color]) || 'bg-gray-300'
                    } border border-gray-100 overflow-hidden flex pb-2`}
                  >
                    <div className="schedule-item-text overflow-hidden flex-auto">
                      <span className="font-medium">
                        {view?.title ?? 'Unknown'}
                      </span>
                    </div>
                    <div className="items-start">
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          onRemoveItem(it.i);
                        }}
                        className="rounded hover:bg-red-100 text-red-500 text-xs font-bold p-1"
                        title="Remove from schedule"
                      >
                        X
                      </button>
                    </div>
                  </div>
                );
              })}
            </ResponsiveGridLayout>
          )}
        </div>
      </div>
    </div>
  );
};

export default WeeklySchedule;
