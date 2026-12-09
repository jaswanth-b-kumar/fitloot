import type { Preset } from '@/timer/presets';
import type { TimerConfig } from '@/timer/types';

export type Block =
  | { id: string; kind: 'warmup' | 'cooldown'; seconds: number }
  /** A quick-timer pattern repeated `sets` times, e.g. Tabata × 4. `preset` is null once edited. */
  | { id: string; kind: 'interval'; preset: Preset | null; timer: TimerConfig; sets: number; setRest: number }
  /** Sets end when the athlete taps Done; only the rest between sets is timed. */
  | { id: string; kind: 'strength'; exercise: string; sets: number; reps: number; rest: number };

export type BlockKind = Block['kind'];

export interface Workout { id: string; name: string; blocks: Block[]; updatedAt: number }
