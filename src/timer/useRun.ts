import { useEffect, useReducer } from 'react';
import type { Phase } from './phases';

/*
 * Deadline-based run: each timed phase stores the wall-clock moment it ends, so the timer stays
 * exact after throttling or a locked screen. When several deadlines passed while away, it
 * advances through all of them on the next tick, chaining from the previous deadline.
 */
interface State {
  index: number;
  startedAt: number;
  /** Seconds added to this step with +10s. */ extra: number;
  endsAt: number | null;
  pausedMs: number | null;
  now: number;
  done: boolean;
}
type Action =
  | { type: 'tick'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'skip'; now: number }
  | { type: 'restart'; now: number }
  | { type: 'goto'; index: number; now: number }
  | { type: 'extend'; seconds: number; now: number };

function enter(phases: Phase[], index: number, from: number, now: number): State {
  if (index >= phases.length)
    return {
      index: phases.length - 1,
      startedAt: now,
      extra: 0,
      endsAt: null,
      pausedMs: null,
      now,
      done: true,
    };
  const phase = phases[index];
  return {
    index,
    startedAt: from,
    extra: 0,
    endsAt: phase.timed ? from + phase.seconds * 1000 : null,
    pausedMs: null,
    now,
    done: false,
  };
}

function reducer(phases: Phase[]) {
  return (state: State, action: Action): State => {
    switch (action.type) {
      case 'tick': {
        if (state.done || state.pausedMs !== null) return { ...state, now: action.now };
        let next = { ...state, now: action.now };
        while (!next.done && next.endsAt !== null && next.endsAt <= action.now)
          next = enter(phases, next.index + 1, next.endsAt, action.now);
        return next;
      }
      case 'pause':
        return state.done || state.pausedMs !== null
          ? state
          : {
              ...state,
              now: action.now,
              pausedMs: state.endsAt === null ? 0 : Math.max(0, state.endsAt - action.now),
            };
      case 'resume':
        return state.pausedMs === null
          ? state
          : {
              ...state,
              now: action.now,
              pausedMs: null,
              endsAt: state.endsAt === null ? null : action.now + state.pausedMs,
            };
      case 'skip':
        return enter(phases, state.index + 1, action.now, action.now);
      case 'restart':
        return enter(phases, 0, action.now, action.now);
      case 'goto':
        return enter(phases, action.index, action.now, action.now);
      case 'extend':
        if (state.done || state.endsAt === null) return state;
        return state.pausedMs !== null
          ? {
              ...state,
              extra: state.extra + action.seconds,
              pausedMs: state.pausedMs + action.seconds * 1000,
            }
          : {
              ...state,
              extra: state.extra + action.seconds,
              endsAt: state.endsAt + action.seconds * 1000,
              now: action.now,
            };
    }
  };
}

/** Seconds into the current step after which "previous set" restarts it instead of going back. */
const RESTART_WITHIN = 3;

/** Step that "previous set" goes to: the current work set if well under way, else the last earlier work set. */
function previousSet(phases: Phase[], index: number, elapsed: number) {
  if (phases[index].kind === 'work' && phases[index].timed && elapsed > RESTART_WITHIN)
    return index;
  for (let i = index - 1; i >= 0; i--) if (phases[i].kind === 'work') return i;
  return null;
}

/** First step of the exercise before the current one, or null in a quick timer / the first exercise. */
function previousExercise(phases: Phase[], index: number) {
  const group = phases[index].group;
  if (group === undefined) return null;
  let i = index;
  while (i >= 0 && phases[i].group === group) i--;
  if (i < 0) return null;
  const target = phases[i].group;
  while (i > 0 && phases[i - 1].group === target) i--;
  return i;
}

export function useRun(phases: Phase[]) {
  const [state, dispatch] = useReducer(reducer(phases), undefined, () =>
    enter(phases, 0, Date.now(), Date.now()),
  );
  const paused = state.pausedMs !== null;
  useEffect(() => {
    if (state.done || paused) return;
    const timer = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 100);
    return () => clearInterval(timer);
  }, [state.done, paused]);

  const phase = phases[state.index];
  const remainingMs =
    state.endsAt === null
      ? null
      : paused
        ? (state.pausedMs ?? 0)
        : Math.max(0, state.endsAt - state.now);
  const remaining = remainingMs === null ? null : remainingMs / 1000;
  const stepSeconds = phase.seconds + state.extra;
  const elapsed = remaining === null ? 0 : stepSeconds - remaining;
  const setTarget = state.done ? null : previousSet(phases, state.index, elapsed);
  const exerciseTarget = state.done ? null : previousExercise(phases, state.index);
  const later = phases.slice(state.index + 1).reduce((sum, p) => sum + p.seconds, 0);
  return {
    phase,
    index: state.index,
    done: state.done,
    paused,
    /** Changes whenever a step (re)starts, including restarting the same set. */
    step: `${state.index}@${state.startedAt}`,
    remaining,
    /** Length of this step including any +10s, for the progress ring. */
    stepSeconds,
    remainingFraction:
      remaining === null || !phase.seconds ? 1 : Math.min(1, remaining / stepSeconds),
    totalLeft: (remaining ?? phase.seconds) + later,
    next: phases[state.index + 1] ?? null,
    pause: () => dispatch({ type: 'pause', now: Date.now() }),
    resume: () => dispatch({ type: 'resume', now: Date.now() }),
    skip: () => dispatch({ type: 'skip', now: Date.now() }),
    restart: () => dispatch({ type: 'restart', now: Date.now() }),
    /** Adds time to the current timed step (e.g. after an interruption). */
    extend: (seconds = 10) => dispatch({ type: 'extend', seconds, now: Date.now() }),
    /** Restarts the current set, or goes back to the previous one. Null when there is nothing to go back to. */
    previousSet:
      setTarget === null
        ? null
        : () => dispatch({ type: 'goto', index: setTarget, now: Date.now() }),
    /** Name and jump for the exercise before this one (saved workouts only). */
    previousExercise:
      exerciseTarget === null
        ? null
        : {
            name: phases[exerciseTarget].label.split(' · ')[0],
            go: () => dispatch({ type: 'goto', index: exerciseTarget, now: Date.now() }),
          },
  };
}
