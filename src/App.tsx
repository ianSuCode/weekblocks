import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
} from 'react';
import type { Activity, Block, Placement, Settings } from './types';
import ActivityForm from './components/ActivityForm';
import ActivityPanel from './components/ActivityPanel';
import BlockEditor from './components/BlockEditor';
import Icon from './components/Icon';
import Modal from './components/Modal';
import SettingsDialog from './components/SettingsDialog';
import SlotPicker from './components/SlotPicker';
import WeekGrid from './components/WeekGrid';
import { useBlockDrag, type DragSource } from './hooks/useBlockDrag';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useNow } from './hooks/useNow';
import { usePlan } from './hooks/usePlan';
import { DAY_NAMES, formatDuration, formatTime, shortDay } from './lib/format';
import {
  STEP,
  clamp,
  firstFreeSlot,
  maxDuration,
  nearestFreeStart,
  orderedDays,
  stepStart,
  totalMinutes,
  visibleRange,
} from './lib/schedule';
import { loadSettings, saveSettings } from './lib/storage';

type OpenDialog =
  | { type: 'activities' }
  | { type: 'settings' }
  | { type: 'slot'; slot: Placement }
  | { type: 'block'; id: string }
  /** With a `slot`, the new activity is placed there once saved. */
  | { type: 'activity'; activity: Activity | null; slot?: Placement };

interface Toast {
  id: number;
  text: string;
  undo: boolean;
}

function App() {
  const { plan, commit, undo, redo, canUndo, canRedo } = usePlan();
  const { activities, blocks } = plan;
  const [settings, setSettings] = useState(loadSettings);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const now = useNow();
  const [viewedDay, setViewedDay] = useState(now.day);

  const hasSidebar = useMediaQuery('(min-width: 1024px)');
  const singleDay = useMediaQuery('(max-width: 719px)');

  const canvasRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const week = useMemo(
    () => orderedDays(settings.weekStart),
    [settings.weekStart],
  );
  const days = singleDay ? [viewedDay] : week;
  const range = useMemo(
    () => visibleRange(settings, blocks),
    [settings, blocks],
  );

  const closeDialog = () => setDialog(null);
  const notify = (text: string, canRevert = true) =>
    setToast({ id: Date.now(), text, undo: canRevert });
  const describe = (p: Placement) =>
    `${DAY_NAMES[p.day]} at ${formatTime(p.start, settings.clock)}`;

  const setBlocks = (next: Block[], tag?: string) =>
    commit({ activities, blocks: next }, tag);
  const replaceBlock = (block: Block, tag?: string) =>
    setBlocks(
      blocks.map((b) => (b.id === block.id ? block : b)),
      tag,
    );

  // ---- Placing activities -------------------------------------------------

  const place = (activity: Activity, at: Placement, list = activities) => {
    const block: Block = {
      ...at,
      id: crypto.randomUUID(),
      activityId: activity.id,
      note: '',
    };
    commit({ activities: list, blocks: [...blocks, block] });
    setFreshId(block.id);
    if (singleDay) setViewedDay(at.day);
    notify(`${activity.title} added on ${describe(at)}.`);
  };

  const placeInSlot = (
    activity: Activity,
    slot: Placement,
    list?: Activity[],
  ) =>
    place(
      activity,
      { ...slot, duration: Math.min(slot.duration, activity.minutes) },
      list,
    );

  const placeNext = (activity: Activity) => {
    const day = singleDay ? viewedDay : now.day;
    const from =
      day === now.day
        ? { day, start: Math.ceil(now.minutes / 15) * 15 }
        : { day, start: range.start };
    const slot = firstFreeSlot(blocks, activity.minutes, range, week, from);
    closeDialog();
    if (slot) place(activity, slot);
    else {
      notify(
        `No opening of ${formatDuration(activity.minutes)} left this week.`,
        false,
      );
    }
  };

  const onDrop = (source: DragSource, at: Placement) => {
    if (source.kind === 'new') {
      const activity = activities.find((a) => a.id === source.activityId);
      if (activity) place(activity, at);
      return;
    }
    const { block } = source;
    if (
      at.day !== block.day ||
      at.start !== block.start ||
      at.duration !== block.duration
    ) {
      replaceBlock({ ...block, ...at });
    }
  };

  const { drag, startDrag } = useBlockDrag({
    canvasRef,
    scrollRef,
    days,
    range,
    blocks,
    onDrop,
  });

  // ---- Editing ------------------------------------------------------------

  const removeBlock = (block: Block) => {
    const activity = activities.find((a) => a.id === block.activityId);
    setBlocks(blocks.filter((b) => b.id !== block.id));
    closeDialog();
    notify(
      `${activity?.title ?? 'Block'} removed from ${DAY_NAMES[block.day]}.`,
    );
  };

  const saveBlock = (block: Block, copyTo: number[]) => {
    const copies = copyTo.map((day) => ({
      ...block,
      day,
      id: crypto.randomUUID(),
    }));
    setBlocks([
      ...blocks.map((b) => (b.id === block.id ? block : b)),
      ...copies,
    ]);
    if (singleDay) setViewedDay(block.day);
    closeDialog();
    if (copies.length > 0) {
      notify(`Also added on ${copyTo.map((d) => shortDay(d)).join(', ')}.`);
    }
  };

  const saveActivity = (activity: Activity, slot?: Placement) => {
    const exists = activities.some((a) => a.id === activity.id);
    const list = exists
      ? activities.map((a) => (a.id === activity.id ? activity : a))
      : [...activities, activity];
    closeDialog();
    if (slot) placeInSlot(activity, slot, list);
    else commit({ activities: list, blocks });
  };

  const deleteActivity = (activity: Activity) => {
    commit({
      activities: activities.filter((a) => a.id !== activity.id),
      blocks: blocks.filter((b) => b.activityId !== activity.id),
    });
    closeDialog();
    notify(`${activity.title} deleted.`);
  };

  const clearWeek = () => {
    setBlocks([]);
    notify('Week cleared.');
  };

  const onBlockKey = (e: ReactKeyboardEvent, block: Block) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const vertical = { ArrowUp: -1, ArrowDown: 1 }[e.key] as -1 | 1 | undefined;
    const horizontal = { ArrowLeft: -1, ArrowRight: 1 }[e.key];

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeBlock(block);
    } else if (vertical && e.shiftKey) {
      e.preventDefault();
      const duration = clamp(
        block.duration + vertical * STEP,
        STEP,
        maxDuration(blocks, block, range, block.id),
      );
      if (duration !== block.duration) {
        replaceBlock({ ...block, duration }, `resize-${block.id}`);
      }
    } else if (vertical) {
      e.preventDefault();
      const start = stepStart(blocks, block, vertical, range);
      if (start !== null) replaceBlock({ ...block, start }, `move-${block.id}`);
    } else if (horizontal) {
      e.preventDefault();
      // Skip days that have no room for this block.
      for (
        let i = week.indexOf(block.day) + horizontal;
        i >= 0 && i < week.length;
        i += horizontal
      ) {
        const start = nearestFreeStart(
          blocks,
          { ...block, day: week[i] },
          range,
        );
        if (start !== null) {
          replaceBlock({ ...block, day: week[i], start }, `move-${block.id}`);
          if (singleDay) setViewedDay(week[i]);
          break;
        }
      }
    }
  };

  // ---- Effects ------------------------------------------------------------

  const updateSettings = (next: Settings) => {
    setSettings(next);
    saveSettings(next);
  };

  const undoAndDismiss = useCallback(() => {
    undo();
    setToast(null);
  }, [undo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || dialog) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undoAndDismiss();
      } else if (key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, redo, undoAndDismiss]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Bring a newly added block into view.
  useEffect(() => {
    if (!freshId) return;
    document
      .getElementById(`block-${freshId}`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const timer = setTimeout(() => setFreshId(null), 1200);
    return () => clearTimeout(timer);
  }, [freshId]);

  // Open on the start of the day's plans rather than the first empty hours.
  useEffect(() => {
    const first = blocks.length
      ? Math.min(...blocks.map((b) => b.start)) - 30
      : 8 * 60 - 15;
    const canvas = canvasRef.current;
    if (!canvas || !scrollRef.current) return;
    const perMinute = canvas.offsetHeight / (range.end - range.start);
    scrollRef.current.scrollTop = (first - range.start) * perMinute;
    // Only on first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Render -------------------------------------------------------------

  const planned = totalMinutes(blocks);
  const openBlock =
    dialog?.type === 'block' ? blocks.find((b) => b.id === dialog.id) : null;
  const openBlockActivity =
    openBlock && activities.find((a) => a.id === openBlock.activityId);
  const draggedActivity =
    drag?.source.kind === 'new' && !drag.preview
      ? activities.find(
          (a) => drag.source.kind === 'new' && a.id === drag.source.activityId,
        )
      : null;

  const panel = {
    activities,
    blocks,
    onCreate: () => setDialog({ type: 'activity', activity: null }),
    onEdit: (activity: Activity) => setDialog({ type: 'activity', activity }),
    onPlace: placeNext,
  };

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-1 px-4 py-2.5">
        <h1 className="text-xl font-extrabold tracking-tight">Weekblocks</h1>
        <p className="ml-3 truncate text-muted max-sm:hidden">
          {planned > 0
            ? `${formatDuration(planned)} planned`
            : 'Nothing planned yet'}
        </p>
        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            className="icon-btn"
            onClick={undoAndDismiss}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            className="icon-btn max-sm:hidden"
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Icon name="redo" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={clearWeek}
            disabled={blocks.length === 0}
            aria-label="Clear week"
            title="Clear week"
          >
            <Icon name="trash" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDialog({ type: 'settings' })}
            aria-label="Settings"
            title="Settings"
          >
            <Icon name="settings" />
          </button>
          {!hasSidebar && (
            <button
              type="button"
              className="btn btn-primary ml-2"
              onClick={() => setDialog({ type: 'activities' })}
            >
              Activities
            </button>
          )}
        </div>
      </header>

      {singleDay && (
        <nav className="day-tabs" aria-label="Day">
          {week.map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={day === viewedDay}
              aria-label={DAY_NAMES[day]}
              className={day === now.day ? 'is-today' : ''}
              onClick={() => setViewedDay(day)}
            >
              {shortDay(day)}
              <i
                className={
                  blocks.some((b) => b.day === day) ? 'has-blocks' : ''
                }
              />
            </button>
          ))}
        </nav>
      )}

      <div className="flex min-h-0 flex-1 lg:pl-4">
        {hasSidebar && (
          <aside className="w-72 shrink-0 overflow-y-auto pr-4 pb-4">
            <h2 className="sr-only">Activities</h2>
            <ActivityPanel
              {...panel}
              onDragStart={(e: PointerEvent, a: Activity) =>
                startDrag(e, {
                  kind: 'new',
                  activityId: a.id,
                  duration: a.minutes,
                })
              }
            />
          </aside>
        )}
        <main className="min-w-0 flex-1">
          <WeekGrid
            days={days}
            range={range}
            activities={activities}
            blocks={blocks}
            clock={settings.clock}
            now={now}
            drag={drag}
            freshId={freshId}
            canvasRef={canvasRef}
            scrollRef={scrollRef}
            onDragStart={(e, kind, block) => startDrag(e, { kind, block })}
            onOpenBlock={(block) => setDialog({ type: 'block', id: block.id })}
            onPickSlot={(slot) =>
              setDialog(
                activities.length > 0
                  ? { type: 'slot', slot }
                  : { type: 'activity', activity: null, slot },
              )
            }
            onBlockKey={onBlockKey}
          />
        </main>
      </div>

      {draggedActivity && drag && (
        <div
          className="drag-chip"
          data-color={draggedActivity.color}
          style={{ transform: `translate(${drag.x + 10}px, ${drag.y + 10}px)` }}
        >
          {draggedActivity.title}
        </div>
      )}

      <div role="status" className="toast-region">
        {toast && (
          <div key={toast.id} className="toast">
            <span>{toast.text}</span>
            {toast.undo && canUndo && (
              <button type="button" onClick={undoAndDismiss}>
                Undo
              </button>
            )}
          </div>
        )}
      </div>

      {dialog?.type === 'activities' && (
        <Modal title="Activities" onClose={closeDialog}>
          <ActivityPanel {...panel} />
        </Modal>
      )}
      {dialog?.type === 'settings' && (
        <SettingsDialog
          settings={settings}
          onChange={updateSettings}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'slot' && (
        <SlotPicker
          slot={dialog.slot}
          activities={activities}
          clock={settings.clock}
          onPick={(activity) => {
            closeDialog();
            placeInSlot(activity, dialog.slot);
          }}
          onCreate={() =>
            setDialog({ type: 'activity', activity: null, slot: dialog.slot })
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'activity' && (
        <ActivityForm
          activity={dialog.activity}
          scheduledCount={
            blocks.filter((b) => b.activityId === dialog.activity?.id).length
          }
          onSave={(activity) => saveActivity(activity, dialog.slot)}
          onDelete={deleteActivity}
          onClose={closeDialog}
        />
      )}
      {openBlock && openBlockActivity && (
        <BlockEditor
          key={openBlock.id}
          block={openBlock}
          activity={openBlockActivity}
          activities={activities}
          blocks={blocks}
          days={week}
          clock={settings.clock}
          onSave={saveBlock}
          onRemove={removeBlock}
          onEditActivity={(activity) =>
            setDialog({ type: 'activity', activity })
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}

export default App;
