import type { TimerConfig } from './types';

export const variants = [
  { work: 40, rest: 20 }, { work: 30, rest: 15 }, { work: 45, rest: 15 },
] as const;

const defaults = { warmup: false, warmupSeconds: 10, finalRest: false };
export const presets = {
  Tabata: { ...defaults, work: 20, rest: 10, rounds: 8, warmup: true },
  HIIT: { ...defaults, ...variants[0], rounds: 10 },
  Boxing: { ...defaults, work: 180, rest: 60, rounds: 12, warmup: true, warmupSeconds: 15 },
  EMOM: { ...defaults, work: 60, rest: 0, rounds: 10 },
} satisfies Record<string, TimerConfig>;
export type Preset = keyof typeof presets;
