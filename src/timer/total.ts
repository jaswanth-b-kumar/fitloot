import type { TimerConfig } from './types';

export function totalSeconds({
  work,
  rest,
  rounds,
  warmup,
  warmupSeconds,
  finalRest,
}: TimerConfig) {
  return (
    (warmup ? warmupSeconds : 0) + rounds * work + (rounds - 1) * rest + (finalRest ? rest : 0)
  );
}

export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function timerCaption({
  rounds,
  work,
  rest,
}: Pick<TimerConfig, 'rounds' | 'work' | 'rest'>) {
  return `${rounds} ${rounds === 1 ? 'round' : 'rounds'} · ${work}s${rest ? ` / ${rest}s` : ''}`;
}
