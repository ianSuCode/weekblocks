import { useState, type FormEvent } from 'react';
import { COLORS, type Activity } from '../types';
import { DAY_MINUTES, STEP, clamp, snap } from '../lib/schedule';
import { formatDuration } from '../lib/format';
import Modal from './Modal';

const PRESETS = [15, 30, 45, 60, 90, 120];

interface ActivityFormProps {
  /** null creates a new activity. */
  activity: Activity | null;
  scheduledCount: number;
  onSave: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onClose: () => void;
}

const ActivityForm = ({
  activity,
  scheduledCount,
  onSave,
  onDelete,
  onClose,
}: ActivityFormProps) => {
  const [draft, setDraft] = useState<Activity>(
    activity ?? {
      id: '',
      title: '',
      desc: '',
      place: '',
      minutes: 30,
      color: 'blue',
    },
  );
  const [minutes, setMinutes] = useState(String(draft.minutes));
  const set = (patch: Partial<Activity>) => setDraft({ ...draft, ...patch });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    onSave({
      ...draft,
      id: draft.id || crypto.randomUUID(),
      title,
      desc: draft.desc.trim(),
      place: draft.place.trim(),
      minutes: clamp(snap(Number(minutes) || STEP), STEP, DAY_MINUTES),
    });
  };

  return (
    <Modal
      title={activity ? 'Edit activity' : 'New activity'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="field">
          <span>Title</span>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            pattern=".*\S.*"
            title="Enter a title"
            maxLength={80}
            autoFocus
            required
          />
        </label>

        <div className="field">
          <label htmlFor="activity-minutes">Usual length in minutes</label>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              id="activity-minutes"
              type="number"
              inputMode="numeric"
              className="!w-20"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              min={STEP}
              max={DAY_MINUTES}
              step={STEP}
              required
            />
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                className="chip"
                aria-pressed={Number(minutes) === m}
                onClick={() => setMinutes(String(m))}
              >
                {formatDuration(m)}
              </button>
            ))}
          </div>
        </div>

        <fieldset className="field">
          <legend>Color</legend>
          <div className="flex gap-2">
            {COLORS.map((color) => (
              <label key={color} className="swatch" data-color={color}>
                <input
                  type="radio"
                  name="color"
                  className="sr-only"
                  checked={draft.color === color}
                  onChange={() => set({ color })}
                  aria-label={color}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span>Place (optional)</span>
          <input
            type="text"
            value={draft.place}
            onChange={(e) => set({ place: e.target.value })}
          />
        </label>

        <label className="field">
          <span>Description (optional)</span>
          <textarea
            rows={2}
            value={draft.desc}
            onChange={(e) => set({ desc: e.target.value })}
          />
        </label>

        <div className="flex items-center justify-between gap-3 pt-1">
          {activity ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => onDelete(activity)}
            >
              {scheduledCount > 0
                ? `Delete with ${scheduledCount} scheduled`
                : 'Delete'}
            </button>
          ) : (
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary">
            {activity ? 'Save changes' : 'Create activity'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ActivityForm;
