import type { Phase } from './phases';

// Angles are clockwise in degrees from twelve o'clock.
export function phaseArcs(phases: Phase[]) {
  const steps = phases.filter((phase) => phase.seconds > 0);
  const total = steps.reduce((sum, phase) => sum + phase.seconds, 0) || 1;
  let angle = 0;
  return steps.map(({ kind, seconds }) => {
    const start = angle;
    angle += (360 * seconds) / total;
    const inset = Math.min(0.65, (angle - start) / 5);
    return { phase: kind, start: start + inset, end: angle - inset };
  });
}
