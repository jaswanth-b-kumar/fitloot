import { finalRestOf, type TimerConfig } from './types';

export function totalSeconds(t: TimerConfig) {
  return (
    (t.warmup ? t.warmupSeconds : 0) + t.rounds * t.work + (t.rounds - 1) * t.rest + finalRestOf(t)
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
