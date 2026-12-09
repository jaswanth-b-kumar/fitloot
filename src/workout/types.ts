import type { Activity } from '@/timer/presets';
import type { TimerConfig } from '@/timer/types';

export type Block =
  | { id: string; kind: 'warmup' | 'cooldown'; seconds: number }
  /**
   * An activity's interval pattern repeated `sets` times, e.g. HIIT Tabata × 4.
   * `option` indexes the activity's options and is null once the timings are edited.
   */
  | {
      id: string;
      kind: 'interval';
      preset: Activity | null;
      option?: number | null;
      timer: TimerConfig;
      sets: number;
      setRest: number;
    }
  /** Sets end when the athlete taps Done; only the rest between sets is timed. */
  | { id: string; kind: 'strength'; exercise: string; sets: number; reps: number; rest: number };

export type BlockKind = Block['kind'];

export interface Workout {
  id: string;
  name: string;
  blocks: Block[];
  updatedAt: number;
}
