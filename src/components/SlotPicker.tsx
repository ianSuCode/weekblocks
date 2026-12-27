import type { Activity, Placement, Settings } from '../types';
import { DAY_NAMES, formatDuration, formatTime } from '../lib/format';
import Modal from './Modal';

interface SlotPickerProps {
  /** `duration` is the free time available from `start`. */
  slot: Placement;
  activities: Activity[];
  clock: Settings['clock'];
  onPick: (activity: Activity) => void;
  onCreate: () => void;
  onClose: () => void;
}

const SlotPicker = ({
  slot,
  activities,
  clock,
  onPick,
  onCreate,
  onClose,
}: SlotPickerProps) => (
  <Modal
    title={`${DAY_NAMES[slot.day]} at ${formatTime(slot.start, clock)}`}
    onClose={onClose}
  >
    <ul className="mb-3 flex flex-col gap-1.5">
      {activities.map((activity) => {
        const shortened = activity.minutes > slot.duration;
        return (
          <li key={activity.id}>
            <button
              type="button"
              data-color={activity.color}
              className="activity w-full justify-between py-2.5 pr-3 pl-4 text-left"
              onClick={() => onPick(activity)}
            >
              <span className="min-w-0 truncate font-semibold">
                {activity.title}
              </span>
              <span className="activity-meta shrink-0">
                {shortened
                  ? `shortened to ${formatDuration(slot.duration)}`
                  : formatDuration(activity.minutes)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
    <button type="button" className="btn w-full" onClick={onCreate}>
      New activity
    </button>
  </Modal>
);

export default SlotPicker;
