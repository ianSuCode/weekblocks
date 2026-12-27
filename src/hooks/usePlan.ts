import { useCallback, useEffect, useRef, useState } from 'react';
import type { Plan } from '../types';
import { loadPlan, savePlan } from '../lib/storage';

const HISTORY_LIMIT = 100;
const MERGE_MS = 1000;

interface History {
  past: Plan[];
  present: Plan;
  future: Plan[];
}

/** The plan, saved to localStorage, with undo and redo. */
export function usePlan() {
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    present: loadPlan(),
    future: [],
  }));
  const lastEdit = useRef({ tag: '', at: 0 });

  useEffect(() => savePlan(history.present), [history.present]);

  /**
   * Replaces the plan. Edits sharing a `tag` in quick succession (such as a
   * held arrow key) become a single undo step.
   */
  const commit = useCallback((next: Plan, tag = '') => {
    const now = Date.now();
    const merge =
      tag !== '' &&
      lastEdit.current.tag === tag &&
      now - lastEdit.current.at < MERGE_MS;
    lastEdit.current = { tag, at: now };
    setHistory((h) => ({
      past: merge ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
      present: next,
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    lastEdit.current = { tag: '', at: 0 };
    setHistory((h) =>
      h.past.length === 0
        ? h
        : {
            past: h.past.slice(0, -1),
            present: h.past[h.past.length - 1],
            future: [h.present, ...h.future],
          },
    );
  }, []);

  const redo = useCallback(() => {
    lastEdit.current = { tag: '', at: 0 };
    setHistory((h) =>
      h.future.length === 0
        ? h
        : {
            past: [...h.past, h.present],
            present: h.future[0],
            future: h.future.slice(1),
          },
    );
  }, []);

  return {
    plan: history.present,
    commit,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
