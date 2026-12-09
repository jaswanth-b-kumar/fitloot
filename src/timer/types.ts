export interface TimerConfig {
  work: number;
  rest: number;
  rounds: number;
  warmupSeconds: number;
  warmup: boolean;
  finalRest: boolean;
  /** Length of the rest after the last round; older saved timers lack it and reuse `rest`. */
  finalRestSeconds?: number;
}

/** Seconds of rest after the last round (0 when that rest is off). */
export function finalRestOf(t: Pick<TimerConfig, 'finalRest' | 'finalRestSeconds' | 'rest'>) {
  return t.finalRest ? (t.finalRestSeconds ?? t.rest) : 0;
}
