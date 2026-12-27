import type { PointerEvent } from 'react';
import type { Activity, Block } from '../types';
import { formatDuration } from '../lib/format';
import Icon from './Icon';

interface ActivityPanelProps {
  activities: Activity[];
  blocks: Block[];
  onCreate: () => void;
  onEdit: (activity: Activity) => void;
  onPlace: (activity: Activity) => void;
  /** Omitted where the grid isn't visible next to the list. */
  onDragStart?: (e: PointerEvent, activity: Activity) => void;
}

const ActivityPanel = ({
  activities,
  blocks,
  onCreate,
  onEdit,
  onPlace,
  onDragStart,
}: ActivityPanelProps) => (
  <div className="flex flex-col gap-2">
    {activities.length === 0 && (
      <p className="py-4 text-muted">
        Activities are the things you do every week. Create one, then place it
        as often as you need.
      </p>
    )}
    <ul className="flex flex-col gap-1.5">
      {activities.map((activity) => {
        const placed = blocks.filter((b) => b.activityId === activity.id);
        return (
          <li
            key={activity.id}
            data-color={activity.color}
            className={`activity ${onDragStart ? 'can-drag' : ''}`}
            onPointerDown={(e) => {
              if ((e.target as Element).closest('button')) return;
              if (e.pointerType === 'mouse') onDragStart?.(e, activity);
            }}
          >
            <div className="min-w-0 flex-1 py-2 pl-4">
              <p className="truncate font-semibold" title={activity.title}>
                {activity.title}
              </p>
              <p className="activity-meta">
                {formatDuration(activity.minutes)}
                {placed.length > 0 && `, ${placed.length}× this week`}
              </p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEdit(activity)}
              aria-label={`Edit ${activity.title}`}
              title="Edit"
            >
              <Icon name="edit" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onPlace(activity)}
              aria-label={`Add ${activity.title} to the next free time`}
              title="Add to the next free time"
            >
              <Icon name="plus" size={20} />
            </button>
          </li>
        );
      })}
    </ul>
    <button type="button" className="btn w-full" onClick={onCreate}>
      New activity
    </button>
  </div>
);

export default ActivityPanel;
