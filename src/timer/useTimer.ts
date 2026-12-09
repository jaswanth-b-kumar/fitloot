import { useState } from 'react';
import { activities, configFor, type Activity } from './presets';
import type { TimerConfig } from './types';

/** Quick-timer state: the chosen activity and interval option, or custom once a value is edited. */
export function useTimer() {
  const [activity, setActivity] = useState<Activity>('HIIT');
  const [option, setOption] = useState<number | null>(0);
  const [config, setConfig] = useState<TimerConfig>(() => configFor('HIIT'));

  function select(next: Activity, nextOption = 0) {
    setActivity(next);
    setOption(nextOption);
    setConfig((current) => ({
      ...configFor(next, nextOption),
      // Warm-up and final rest are the user's own settings; keep them across activities.
      warmup: current.warmup,
      warmupSeconds: current.warmupSeconds,
      finalRest: current.finalRest,
      finalRestSeconds: current.finalRestSeconds,
    }));
  }

  function edit(patch: Partial<TimerConfig>) {
    setConfig((current) => ({ ...current, ...patch }));
    if ('work' in patch || 'rest' in patch || 'rounds' in patch) setOption(null);
  }

  return { config, activity, option, action: activities[activity].action, select, edit };
}
