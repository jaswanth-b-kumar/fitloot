import type { Phase } from './phases';

/** The kettlebell's voice: short, specific pushes that change as the phase runs down. */
export function coachLine(phase: Phase, remaining: number | null, next: Phase | null): string {
  const upNext = next ? `Next: ${next.label.split(' · ')[0]}` : 'Last one — finish strong';
  if (phase.kind === 'prepare')
    return remaining !== null && remaining <= 3 ? 'Get set…' : 'Loosen up. Big effort coming.';
  if (phase.kind === 'rest')
    return remaining !== null && remaining <= 3 ? 'Up you get!' : `Breathe. ${upNext}`;
  if (remaining === null) return 'Finish the set, then tap Done';
  if (remaining <= 3) return 'Drive it home!';
  if (remaining <= 10) return 'Final push — don’t slow down!';
  if (remaining / phase.seconds <= 0.5) return 'Halfway. Hold the pace.';
  return 'Strong start. Own every rep.';
}
