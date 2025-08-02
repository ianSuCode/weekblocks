import React, { useEffect, useState, useContext, useRef } from 'react';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import AppContext from '../context/app-context';
import type { Activity, SchelduleItem } from '../types';
import { WidthProvider, Responsive, type Layout } from 'react-grid-layout';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface WeeklyScheduleProps {
  newlyAddedActivity: Activity | null;
}

const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({
  newlyAddedActivity,
}) => {
  const { dayHourCount, startHour, daysOfWeek, minuteStep, colorMap } =
    useContext(AppContext);
  const hoursOfDay = Array.from({ length: dayHourCount }, (_, i) =>
    `${i + startHour}`.padStart(2, '0')
  );
  const hourMinuteStepCount = 60 / minuteStep;
  const gridLayoutRowCount = dayHourCount * hourMinuteStepCount;

  const wrapperRef = useRef(null);
  const scheduleItemMapRef = useRef(new Map<string, SchelduleItem>());
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [cellSize, setCellSize] = useState({ width: 0, height: 0, step: 0 });
  const [isReady, setIsReady] = useState(false);

  // Update dimensions when container size changes
  useEffect(() => {
    const updateDimensions = (rect: { height: number; width: number }) => {
      if (wrapperRef.current) {
        const cellWdith = Math.floor((rect.width - 30) / 7) - 1;
        let cellHeight = (rect.height - 30) / 14;
        const cellStep = Math.floor(cellHeight / hourMinuteStepCount);
        cellHeight = cellStep * hourMinuteStepCount;
        console.log(cellHeight, minuteStep, cellStep);

        setCellSize({ width: cellWdith, height: cellHeight, step: cellStep });

        // Set as ready only when cell sizes are non-zero
        if (cellWdith > 0 && cellHeight > 0 && cellStep > 0) {
          setIsReady(true);
        }
      }
    };

    // Create resize observer to recalculate on parent size changes
    const resizeObserver = new ResizeObserver((entries) =>
      updateDimensions(entries[0].contentRect)
    );
    if (wrapperRef.current) {
      resizeObserver.observe(wrapperRef.current);
    }

    // Clean up
    return () => {
      if (wrapperRef.current) {
        resizeObserver.unobserve(wrapperRef.current);
      }
    };
  }, []);

  // Handle newly added activity
  useEffect(() => {
    if (newlyAddedActivity) {
      // default
      const id = Date.now().toString();
      const minuteStepCount = newlyAddedActivity.minutes / minuteStep;

      const newScheduleItem: SchelduleItem = {
        title: newlyAddedActivity.title,
        activity: newlyAddedActivity,
      };

      const pos = findAvailablePosition(minuteStepCount);
      if (pos.x === -1 || pos.y === -1) return;

      const layout: Layout = {
        i: id,
        x: pos.x,
        y: pos.y,
        w: 1,
        h: minuteStepCount,
        minH: 1,
        maxW: 1, // Cannot resize width
        minW: 1,
        isBounded: true,
      };
      scheduleItemMapRef.current.set(id, newScheduleItem);
      setLayouts((prevItems) => [...prevItems, layout]);
    }
  }, [newlyAddedActivity]);

  const onLayoutChange = (layout: Layout[]) => {
    console.log('layout change', layout);
    setLayouts(layout);
  };

  const createScheduleElement = (id: string) => {
    const schedule = scheduleItemMapRef.current.get(id);
    if (!schedule) return <div>Unknown</div>;
    return (
      <div className="schedule-item-text overflow-hidden flex-auto">
        <span className="font-medium">{schedule.title}</span>
      </div>
    );
  };

  // Improved findAvailablePosition function to find the first available spot
  const findAvailablePosition = (height: number) => {
    // Create a 2D grid to track occupied cells (day x time slots)
    const occupancyGrid = Array(7)
      .fill(null)
      .map(() => Array(gridLayoutRowCount).fill(false));

    // Mark all occupied positions in the grid
    layouts.forEach((item) => {
      for (let x = item.x; x < item.x + item.w; x++) {
        for (let y = item.y; y < item.y + item.h; y++) {
          if (x >= 0 && x < 7 && y >= 0 && y < gridLayoutRowCount) {
            occupancyGrid[x][y] = true;
          }
        }
      }
    });

    // Find the first available spot that can fit our activity
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      for (
        let timeSlot = 0;
        timeSlot <= gridLayoutRowCount - height;
        timeSlot++
      ) {
        let canFit = true;

        // Check if all required slots are available
        for (let h = 0; h < height; h++) {
          if (occupancyGrid[dayIndex][timeSlot + h]) {
            canFit = false;
            break;
          }
        }

        if (canFit) {
          return { x: dayIndex, y: timeSlot };
        }
      }
    }

    // If no spot is found
    return { x: -1, y: -1 };
  };

  const handleRemoveItem = (id: string) => {
    console.log('Delete item:', id);

    // Remove from scheduleItemMapRef
    scheduleItemMapRef.current.delete(id);

    // Create a new array without the deleted item
    const updatedLayouts = layouts.filter((item) => item.i !== id);

    // Update the state with the new array
    setLayouts(updatedLayouts);
  };

  return (
    <div className="weekly-schedule-wrapper" ref={wrapperRef}>
      <div
        className={`weekly-schedule ${isReady ? 'visible' : ''}`}
        data-cell-width={cellSize.width}
        data-cell-height={cellSize.height}
      >
        <div></div>
        {daysOfWeek.map((day, index) => (
          <div key={index} className="day-header">
            {day}
          </div>
        ))}

        {hoursOfDay.map((hour, index) => (
          <div key={index}>{hour}</div>
        ))}
        <div className="content-cell">
          <ResponsiveGridLayout
            className="layout"
            cols={{ lg: 7 }}
            breakpoints={{ lg: 1200 }}
            rowHeight={cellSize.step}
            width={1200}
            compactType={null}
            preventCollision={true}
            resizeHandles={['s']}
            margin={[0, 0]} // Add small margin to match your gap
            containerPadding={[0, 0]}
            style={{ width: '100%', height: '100%' }}
            maxRows={gridLayoutRowCount}
            onLayoutChange={onLayoutChange}
          >
            {layouts.map((it) => (
              <div
                key={it.i}
                data-grid={it}
                className={`${
                  colorMap[
                    scheduleItemMapRef.current.get(it.i)?.activity
                      ?.color as string
                  ] ?? 'bg-gray-500'
                } border border-gray-100 overflow-hidden flex pb-2`}
              >
                {createScheduleElement(it.i)}
                <div className="items-start">
                  <button
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleRemoveItem(it.i);
                    }}
                    className="rounded hover:bg-red-100 text-red-500 text-xs font-bold p-1"
                  >
                    X
                  </button>
                </div>
              </div>
            ))}
          </ResponsiveGridLayout>
        </div>
      </div>
    </div>
  );
};

export default WeeklySchedule;
