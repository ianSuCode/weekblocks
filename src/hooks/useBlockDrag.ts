import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import type { Block, Placement, Range } from '../types';
import {
  STEP,
  clamp,
  maxDuration,
  nearestFreeStart,
  snap,
} from '../lib/schedule';

export type DragSource =
  | { kind: 'move' | 'resize'; block: Block }
  | { kind: 'new'; activityId: string; duration: number };

export interface DragState {
  source: DragSource;
  /** Where the block would land, or null when it can't be dropped here. */
  preview: Placement | null;
  x: number;
  y: number;
}

interface Options {
  /** Element covering exactly the day columns, without headers. */
  canvasRef: RefObject<HTMLElement | null>;
  scrollRef: RefObject<HTMLElement | null>;
  days: number[];
  range: Range;
  blocks: Block[];
  onDrop: (source: DragSource, placement: Placement) => void;
}

const MOUSE_SLOP = 4;
const TOUCH_SLOP = 8;
const LONG_PRESS_MS = 260;
const EDGE = 44;

/**
 * Pointer-driven dragging: from the activity list, between days, and by the
 * bottom edge. With touch, a move starts on long-press so swiping still scrolls.
 */
export function useBlockDrag(options: Options) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const latest = useRef(options);
  const cancel = useRef<(() => void) | null>(null);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => () => cancel.current?.(), []);

  const start = useCallback((e: ReactPointerEvent, source: DragSource) => {
    if (e.button !== 0 || !e.isPrimary || cancel.current) return;

    const pointerId = e.pointerId;
    const origin = { x: e.clientX, y: e.clientY };
    const point = { ...origin };
    const waitForPress = e.pointerType !== 'mouse' && source.kind === 'move';
    let current: DragState | null = null;
    let frame = 0;

    const minutesAt = (y: number) => {
      const { canvasRef, range } = latest.current;
      const rect = canvasRef.current!.getBoundingClientRect();
      const perPx = (range.end - range.start) / rect.height;
      return range.start + (y - rect.top) * perPx;
    };
    // Keep the block under the same part of the pointer as when it was picked up.
    const grab =
      source.kind === 'move' && latest.current.canvasRef.current
        ? minutesAt(origin.y) - source.block.start
        : 0;

    const locate = (): Placement | null => {
      const { canvasRef, scrollRef, days, range, blocks } = latest.current;
      if (!canvasRef.current || !scrollRef.current) return null;

      if (source.kind === 'resize') {
        const { block } = source;
        const longest = maxDuration(blocks, block, range, block.id);
        const wanted = snap(minutesAt(point.y)) - block.start;
        return {
          day: block.day,
          start: block.start,
          duration: clamp(wanted, STEP, longest),
        };
      }

      const rect = canvasRef.current.getBoundingClientRect();
      const view = scrollRef.current.getBoundingClientRect();
      const inside =
        point.x >= rect.left &&
        point.x < rect.right &&
        point.y >= view.top &&
        point.y <= view.bottom;
      if (!inside) return null;

      const column = Math.floor(
        ((point.x - rect.left) / rect.width) * days.length,
      );
      const duration =
        source.kind === 'new' ? source.duration : source.block.duration;
      const want = {
        day: days[clamp(column, 0, days.length - 1)],
        start: snap(minutesAt(point.y) - grab),
        duration,
      };
      const ignore = source.kind === 'move' ? source.block.id : undefined;
      const free = nearestFreeStart(blocks, want, range, ignore);
      return free === null ? null : { ...want, start: free };
    };

    const update = () => {
      current = { source, preview: locate(), x: point.x, y: point.y };
      setDrag(current);
    };

    const autoScroll = () => {
      const el = latest.current.scrollRef.current;
      if (el && current) {
        const view = el.getBoundingClientRect();
        const overGrid = point.x >= view.left && point.x <= view.right;
        const up = view.top + EDGE - point.y;
        const down = point.y - (view.bottom - EDGE);
        const speed = down > 0 ? down : up > 0 ? -up : 0;
        if (overGrid && speed !== 0) {
          const before = el.scrollTop;
          el.scrollTop += clamp(speed / 4, -12, 12);
          if (el.scrollTop !== before) update();
        }
      }
      frame = requestAnimationFrame(autoScroll);
    };

    const activate = () => {
      document.documentElement.classList.add(
        source.kind === 'resize' ? 'is-resizing' : 'is-dragging',
      );
      update();
      frame = requestAnimationFrame(autoScroll);
    };

    const finish = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove('is-resizing', 'is-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('touchmove', onTouchMove);
      cancel.current = null;
      if (current) {
        // The browser fires a click after the drop; it must not open anything.
        const swallow = (event: MouseEvent) => {
          event.stopPropagation();
          event.preventDefault();
        };
        window.addEventListener('click', swallow, {
          capture: true,
          once: true,
        });
        setTimeout(
          () => window.removeEventListener('click', swallow, true),
          50,
        );
      }
      current = null;
      setDrag(null);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      point.x = event.clientX;
      point.y = event.clientY;
      if (current) {
        update();
        return;
      }
      const moved = Math.hypot(point.x - origin.x, point.y - origin.y);
      if (waitForPress) {
        if (moved > TOUCH_SLOP) finish(); // it's a scroll
      } else if (moved > MOUSE_SLOP) {
        activate();
      }
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const preview = current?.preview;
      finish();
      if (preview) latest.current.onDrop(source, preview);
    };
    const onCancel = (event: PointerEvent) => {
      if (event.pointerId === pointerId) finish();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && current) {
        event.preventDefault();
        event.stopPropagation();
        finish();
      }
    };
    // Once dragging has begun, stop the browser from turning it into a scroll.
    const onTouchMove = (event: TouchEvent) => {
      if (current) event.preventDefault();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    const timer = waitForPress
      ? setTimeout(activate, LONG_PRESS_MS)
      : undefined;
    cancel.current = finish;
  }, []);

  return { drag, startDrag: start };
}
