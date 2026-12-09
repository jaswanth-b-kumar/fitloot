import { finalRestOf, type TimerConfig } from './types';

export type PhaseKind = 'prepare' | 'work' | 'rest';
/** One step of a run. Untimed steps (strength sets) end on a tap; `seconds` is then an estimate. */
export interface Phase {
  kind: PhaseKind;
  label: string;
  seconds: number;
  timed: boolean;
  /** Which exercise (workout block) the step belongs to; absent for a quick timer. */
  group?: number;
}

export function intervalPhases(t: TimerConfig, label = 'Work'): Phase[] {
  const out: Phase[] = [];
  if (t.warmup)
    out.push({ kind: 'prepare', label: 'Warm-up', seconds: t.warmupSeconds, timed: true });
  for (let r = 1; r <= t.rounds; r++) {
    out.push({
      kind: 'work',
      label: `${label} · round ${r} of ${t.rounds}`,
      seconds: t.work,
      timed: true,
    });
    if (r < t.rounds && t.rest > 0)
      out.push({ kind: 'rest', label: 'Rest', seconds: t.rest, timed: true });
  }
  if (finalRestOf(t) > 0) {
    out.push({ kind: 'rest', label: 'Final rest', seconds: finalRestOf(t), timed: true });
  }
  return out;
}

export function phasesSeconds(phases: Phase[]) {
  return phases.reduce((total, phase) => total + phase.seconds, 0);
}
