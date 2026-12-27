import { useState, type FormEvent } from 'react';
import type { Activity, Block, Settings } from '../types';
import { DAY_MINUTES, STEP, findConflict, snap } from '../lib/schedule';
import {
  DAY_NAMES,
  formatRange,
  fromTimeInput,
  shortDay,
  toTimeInput,
} from '../lib/format';
import Icon from './Icon';
import Modal from './Modal';

interface BlockEditorProps {
  block: Block;
  activity: Activity;
  activities: Activity[];
  blocks: Block[];
  days: number[];
  clock: Settings['clock'];
  /** `copyTo` lists extra days that get the same block. */
  onSave: (block: Block, copyTo: number[]) => void;
  onRemove: (block: Block) => void;
  onEditActivity: (activity: Activity) => void;
  onClose: () => void;
}

const BlockEditor = ({
  block,
  activity,
  activities,
  blocks,
  days,
  clock,
  onSave,
  onRemove,
  onEditActivity,
  onClose,
}: BlockEditorProps) => {
  const [day, setDay] = useState(block.day);
  const [time, setTime] = useState(toTimeInput(block.start));
  const [minutes, setMinutes] = useState(String(block.duration));
  const [note, setNote] = useState(block.note);
  const [copyTo, setCopyTo] = useState<number[]>([]);

  const start = snap(fromTimeInput(time) ?? -1);
  const duration = snap(Number(minutes));
  const placement = { day, start, duration };

  const clashOn = (d: number) =>
    findConflict(blocks, { ...placement, day: d }, block.id);
  const clash = clashOn(day);
  let problem = '';
  if (start < 0 || !(duration >= STEP)) {
    problem = 'Enter a start time and a length of at least 5 minutes.';
  } else if (start + duration > DAY_MINUTES) {
    problem = 'This runs past midnight. Start earlier or make it shorter.';
  } else if (clash) {
    const other = activities.find((a) => a.id === clash.activityId);
    problem = `Overlaps ${other?.title ?? 'another block'}, ${formatRange(clash, clock)}.`;
  }

  // A day picked earlier may have become invalid after changing the time.
  const copies = copyTo.filter((d) => d !== day && !clashOn(d));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!problem) onSave({ ...block, ...placement, note: note.trim() }, copies);
  };

  return (
    <Modal title={activity.title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {(activity.place || activity.desc) && (
          <div className="space-y-0.5 text-muted">
            {activity.place && (
              <p className="flex items-center gap-1.5">
                <Icon name="place" size={16} />
                {activity.place}
              </p>
            )}
            {activity.desc && <p>{activity.desc}</p>}
          </div>
        )}

        <div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="field col-span-2 sm:col-span-1">
              <span>Day</span>
              <select
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
              >
                {days.map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Starts</span>
              <input
                type="time"
                step={STEP * 60}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Minutes</span>
              <input
                type="number"
                inputMode="numeric"
                min={STEP}
                step={STEP}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </label>
          </div>
          <p
            role="status"
            className={`mt-2 text-sm ${problem ? 'font-medium text-danger' : 'text-muted'}`}
          >
            {problem || formatRange(placement, clock)}
          </p>
        </div>

        <fieldset className="field">
          <legend>Also add on</legend>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const unavailable = d === day || problem !== '' || !!clashOn(d);
              return (
                <button
                  key={d}
                  type="button"
                  className="chip !px-0"
                  disabled={unavailable}
                  aria-pressed={copies.includes(d)}
                  aria-label={DAY_NAMES[d]}
                  title={
                    d !== day && unavailable
                      ? 'Already taken at this time'
                      : undefined
                  }
                  onClick={() =>
                    setCopyTo(
                      copies.includes(d)
                        ? copies.filter((x) => x !== d)
                        : [...copies, d],
                    )
                  }
                >
                  {shortDay(d)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="field">
          <span>Note for this time (optional)</span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onRemove(block)}
          >
            Remove
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onEditActivity(activity)}
          >
            Edit activity
          </button>
          <button
            type="submit"
            className="btn btn-primary ml-auto"
            disabled={problem !== ''}
          >
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default BlockEditor;
