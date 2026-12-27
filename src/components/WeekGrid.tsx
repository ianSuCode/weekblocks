import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type { Activity, Block, Placement, Range, Settings } from '../types';
import type { DragState } from '../hooks/useBlockDrag';
import { freeGaps, totalMinutes } from '../lib/schedule';
import {
  DAY_NAMES,
  formatDuration,
  formatRange,
  formatTime,
  shortDay,
} from '../lib/format';
import Icon from './Icon';

const HOUR_PX = 64;
const SLOT = 15; // clicking an empty spot snaps to quarter hours

interface WeekGridProps {
  days: number[];
  range: Range;
  activities: Activity[];
  blocks: Block[];
  clock: Settings['clock'];
  now: { day: number; minutes: number };
  drag: DragState | null;
  /** Block to highlight briefly after it was added. */
  freshId: string | null;
  canvasRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  onDragStart: (e: PointerEvent, kind: 'move' | 'resize', block: Block) => void;
  onOpenBlock: (block: Block) => void;
  onPickSlot: (slot: Placement) => void;
  onBlockKey: (e: KeyboardEvent, block: Block) => void;
}

const WeekGrid = ({
  days,
  range,
  activities,
  blocks,
  clock,
  now,
  drag,
  freshId,
  canvasRef,
  scrollRef,
  onDragStart,
  onOpenBlock,
  onPickSlot,
  onBlockKey,
}: WeekGridProps) => {
  const [hover, setHover] = useState<Placement | null>(null);
  const span = range.end - range.start;
  const byId = new Map(activities.map((a) => [a.id, a]));
  const hourMarks = Array.from(
    { length: span / 60 },
    (_, i) => range.start + i * 60,
  );
  const moving = drag && drag.source.kind !== 'new' ? drag.source.block : null;

  const box = (p: Placement): CSSProperties => ({
    left: `${(days.indexOf(p.day) / days.length) * 100}%`,
    width: `${100 / days.length}%`,
    top: ((p.start - range.start) / 60) * HOUR_PX,
    height: (p.duration / 60) * HOUR_PX,
  });

  /** The free quarter-hour under the pointer, and how much room follows it. */
  const slotAt = (e: MouseEvent<HTMLElement>): Placement | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    const column = Math.floor(
      ((e.clientX - rect.left) / rect.width) * days.length,
    );
    const day = days[column];
    if (day === undefined) return null;
    const at = range.start + ((e.clientY - rect.top) / HOUR_PX) * 60;
    const gap = freeGaps(blocks, day, range).find(
      (g) => at >= g.start && at < g.end,
    );
    if (!gap) return null;
    const start = Math.max(gap.start, Math.floor(at / SLOT) * SLOT);
    return { day, start, duration: gap.end - start };
  };

  const visible = blocks
    .filter((b) => days.includes(b.day))
    .sort(
      (a, b) => days.indexOf(a.day) - days.indexOf(b.day) || a.start - b.start,
    );

  return (
    <div
      ref={scrollRef}
      className="week-scroll"
      role="region"
      aria-label="Week"
      style={
        { '--columns': days.length, '--hour': `${HOUR_PX}px` } as CSSProperties
      }
    >
      {days.length > 1 && (
        <div className="week-head">
          <div />
          {days.map((day) => {
            const planned = totalMinutes(blocks.filter((b) => b.day === day));
            return (
              <div key={day} className={day === now.day ? 'is-today' : ''}>
                <strong>
                  <abbr title={DAY_NAMES[day]}>{shortDay(day)}</abbr>
                </strong>
                <span>{planned > 0 ? formatDuration(planned) : ''}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="week-body">
        <div className="hours" aria-hidden="true">
          {hourMarks.map((m) => (
            <span key={m}>{formatTime(m, clock)}</span>
          ))}
        </div>

        <div
          ref={canvasRef}
          className="canvas"
          style={{ height: (span / 60) * HOUR_PX }}
          onClick={(e) => {
            const slot = e.target === e.currentTarget ? slotAt(e) : null;
            if (slot) onPickSlot(slot);
          }}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const slot =
              e.target === e.currentTarget && e.buttons === 0
                ? slotAt(e)
                : null;
            if (slot?.day !== hover?.day || slot?.start !== hover?.start) {
              setHover(slot);
            }
          }}
          onPointerLeave={() => setHover(null)}
        >
          {days.length > 1 && days.includes(now.day) && (
            <div
              className="today-column"
              style={{
                ...box({ day: now.day, start: 0, duration: 0 }),
                top: 0,
                height: '100%',
              }}
            />
          )}

          {hover && !drag && (
            <div
              className="slot-hint"
              style={box({ ...hover, duration: Math.min(30, hover.duration) })}
            >
              <span>+ {formatTime(hover.start, clock)}</span>
            </div>
          )}

          {visible.map((block) => {
            const activity = byId.get(block.activityId);
            if (!activity) return null;
            const resized =
              drag?.source.kind === 'resize' && moving?.id === block.id
                ? drag.preview
                : null;
            const shown = resized ? { ...block, ...resized } : block;
            const size =
              shown.duration < 15 ? 'xs' : shown.duration < 40 ? 'sm' : 'md';
            const time = formatRange(shown, clock);
            return (
              <div
                key={block.id}
                className={[
                  'block',
                  block.id === freshId && 'is-fresh',
                  drag?.source.kind === 'move' &&
                    moving?.id === block.id &&
                    'is-lifted',
                ]
                  .filter(Boolean)
                  .join(' ')}
                data-color={activity.color}
                data-size={size}
                style={box(shown)}
              >
                <button
                  type="button"
                  id={`block-${block.id}`}
                  className="block-face"
                  title={`${activity.title}, ${time}`}
                  aria-label={`${activity.title}, ${DAY_NAMES[block.day]} ${time}`}
                  aria-describedby="block-help"
                  onPointerDown={(e) => onDragStart(e, 'move', block)}
                  onContextMenu={(e) => {
                    // A long-press picks the block up instead of opening a menu.
                    if (
                      e.nativeEvent instanceof window.PointerEvent &&
                      e.nativeEvent.pointerType !== 'mouse'
                    )
                      e.preventDefault();
                  }}
                  onClick={() => onOpenBlock(block)}
                  onKeyDown={(e) => onBlockKey(e, block)}
                >
                  <span className="block-title">{activity.title}</span>
                  <span className="block-time">{time}</span>
                  {shown.duration >= 60 && (block.note || activity.place) && (
                    <span className="block-extra">
                      {block.note || activity.place}
                    </span>
                  )}
                </button>
                <span
                  className="block-grip"
                  onPointerDown={(e) => onDragStart(e, 'resize', block)}
                />
              </div>
            );
          })}

          {drag?.preview && drag.source.kind !== 'resize' && (
            <div
              className="block is-ghost"
              data-color={
                byId.get(
                  drag.source.kind === 'new'
                    ? drag.source.activityId
                    : drag.source.block.activityId,
                )?.color
              }
              data-size={drag.preview.duration < 15 ? 'xs' : 'sm'}
              style={box(drag.preview)}
            >
              <div className="block-face">
                <span className="block-time">
                  {formatRange(drag.preview, clock)}
                </span>
              </div>
            </div>
          )}

          {days.includes(now.day) &&
            now.minutes >= range.start &&
            now.minutes < range.end && (
              <div
                className="now-line"
                style={{
                  ...box({ day: now.day, start: now.minutes, duration: 0 }),
                }}
              />
            )}

          {activities.length > 0 && blocks.length === 0 && !drag && (
            <div className="empty-hint">
              <Icon name="plus" />
              <p>
                <strong>Your week is open.</strong> Pick any time here to fill
                it
                <span className="max-lg:hidden">
                  , or drag an activity in from the left
                </span>
                .
              </p>
            </div>
          )}
        </div>
      </div>
      <p id="block-help" hidden>
        Enter to edit. Arrow keys to move, Shift with up or down to change the
        length, Delete to remove.
      </p>
    </div>
  );
};

export default WeekGrid;
