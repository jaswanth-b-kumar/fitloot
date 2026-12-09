import { intervalPhases, type Phase } from '@/timer/phases';
import type { Block, Workout } from './types';

/** Used only for totals and the ring; strength sets themselves are untimed. */
export const STRENGTH_SET_SECONDS = 45;

export function blockTitle(block: Block) {
  switch (block.kind) {
    case 'warmup': return 'Warm-up';
    case 'cooldown': return 'Cool-down';
    case 'interval': return (block.preset ?? 'Intervals') + (block.sets > 1 ? ` × ${block.sets}` : '');
    case 'strength': return `${block.exercise.trim() || 'Strength'} · ${block.sets}×${block.reps}`;
  }
}

export function blockPhases(block: Block): Phase[] {
  switch (block.kind) {
    case 'warmup':
    case 'cooldown': return [{ kind: 'prepare', label: blockTitle(block), seconds: block.seconds, timed: true }];
    case 'interval': {
      const name = block.preset ?? 'Intervals';
      const out: Phase[] = [];
      for (let set = 1; set <= block.sets; set++) {
        out.push(...intervalPhases(block.timer, block.sets > 1 ? `${name} set ${set}` : name));
        if (set < block.sets && block.setRest > 0) out.push({ kind: 'rest', label: 'Rest between sets', seconds: block.setRest, timed: true });
      }
      return out;
    }
    case 'strength': {
      const name = block.exercise.trim() || 'Strength';
      const out: Phase[] = [];
      for (let set = 1; set <= block.sets; set++) {
        out.push({ kind: 'work', label: `${name} · set ${set} of ${block.sets} · ${block.reps} reps`, seconds: STRENGTH_SET_SECONDS, timed: false });
        if (set < block.sets && block.rest > 0) out.push({ kind: 'rest', label: 'Rest', seconds: block.rest, timed: true });
      }
      return out;
    }
  }
}

export function workoutPhases(workout: Workout) {
  return workout.blocks.flatMap(blockPhases);
}
