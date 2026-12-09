import { useEffect, useReducer } from 'react';
import type { Phase } from './phases';

/*
 * Deadline-based run: each timed phase stores the wall-clock moment it ends, so the timer stays
 * exact after throttling or a locked screen. When several deadlines passed while away, it
 * advances through all of them on the next tick, chaining from the previous deadline.
 */
interface State { index: number; endsAt: number | null; pausedMs: number | null; now: number; done: boolean }
type Action =
  | { type: 'tick'; now: number } | { type: 'pause'; now: number } | { type: 'resume'; now: number }
  | { type: 'skip'; now: number } | { type: 'restart'; now: number };

function enter(phases: Phase[], index: number, from: number, now: number): State {
  if (index >= phases.length) return { index: phases.length - 1, endsAt: null, pausedMs: null, now, done: true };
  const phase = phases[index];
  return { index, endsAt: phase.timed ? from + phase.seconds * 1000 : null, pausedMs: null, now, done: false };
}

function reducer(phases: Phase[]) {
  return (state: State, action: Action): State => {
    switch (action.type) {
      case 'tick': {
        if (state.done || state.pausedMs !== null) return { ...state, now: action.now };
        let next = { ...state, now: action.now };
        while (!next.done && next.endsAt !== null && next.endsAt <= action.now) next = enter(phases, next.index + 1, next.endsAt, action.now);
        return next;
      }
      case 'pause':
        return state.done || state.pausedMs !== null ? state
          : { ...state, now: action.now, pausedMs: state.endsAt === null ? 0 : Math.max(0, state.endsAt - action.now) };
      case 'resume':
        return state.pausedMs === null ? state
          : { ...state, now: action.now, pausedMs: null, endsAt: state.endsAt === null ? null : action.now + state.pausedMs };
      case 'skip': return enter(phases, state.index + 1, action.now, action.now);
      case 'restart': return enter(phases, 0, action.now, action.now);
    }
  };
}

export function useRun(phases: Phase[]) {
  const [state, dispatch] = useReducer(reducer(phases), undefined, () => enter(phases, 0, Date.now(), Date.now()));
  const paused = state.pausedMs !== null;
  useEffect(() => {
    if (state.done || paused) return;
    const timer = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 100);
    return () => clearInterval(timer);
  }, [state.done, paused]);

  const phase = phases[state.index];
  const remainingMs = state.endsAt === null ? null : paused ? state.pausedMs ?? 0 : Math.max(0, state.endsAt - state.now);
  const remaining = remainingMs === null ? null : remainingMs / 1000;
  const later = phases.slice(state.index + 1).reduce((sum, p) => sum + p.seconds, 0);
  return {
    phase, index: state.index, done: state.done, paused,
    remaining,
    remainingFraction: remaining === null || !phase.seconds ? 1 : remaining / phase.seconds,
    totalLeft: (remaining ?? phase.seconds) + later,
    next: phases[state.index + 1] ?? null,
    pause: () => dispatch({ type: 'pause', now: Date.now() }),
    resume: () => dispatch({ type: 'resume', now: Date.now() }),
    skip: () => dispatch({ type: 'skip', now: Date.now() }),
    restart: () => dispatch({ type: 'restart', now: Date.now() }),
  };
}
