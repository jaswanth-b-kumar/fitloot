import { randomUUID } from 'expo-crypto';
import { configFor } from '@/timer/presets';
import type { TimerConfig } from '@/timer/types';
import type { Block, BlockKind, Workout } from './types';

/** Inside a workout, warm-up and cool-down are their own blocks. */
export function inWorkout(timer: TimerConfig): TimerConfig {
  return { ...timer, warmup: false, finalRest: false };
}

export function newBlock(kind: BlockKind): Block {
  const id = randomUUID();
  switch (kind) {
    case 'warmup':
    case 'cooldown':
      return { id, kind, seconds: 300 };
    case 'interval':
      return {
        id,
        kind,
        preset: 'HIIT',
        option: 0,
        timer: inWorkout(configFor('HIIT')),
        sets: 4,
        setRest: 60,
      };
    case 'strength':
      return { id, kind, exercise: '', sets: 4, reps: 10, rest: 90 };
  }
}

export function newWorkout(): Workout {
  return {
    id: randomUUID(),
    name: 'New workout',
    blocks: [newBlock('warmup'), newBlock('cooldown')],
    updatedAt: Date.now(),
  };
}

export const blockLabels: Record<BlockKind, string> = {
  warmup: 'Warm-up',
  interval: 'Intervals',
  strength: 'Strength',
  cooldown: 'Cool-down',
};
