import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { isActivity, type Activity } from '@/timer/presets';

/** How many activities sit in the top bar. */
export const PIN_LIMIT = 4;
const KEY = 'fitloot.pinnedActivities';
const DEFAULT: Activity[] = ['HIIT', 'Running', 'Boxing', 'EMOM'];

// One shared list so Home and the workout builder always agree.
let pinned: Activity[] = DEFAULT;
const listeners = new Set<() => void>();
const publish = (next: Activity[]) => {
  pinned = next;
  listeners.forEach((fn) => fn());
};

void AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    const saved = (JSON.parse(raw) as unknown[]).filter(isActivity);
    const unique = [...new Set(saved)].slice(0, PIN_LIMIT);
    publish(unique);
  })
  .catch(() => undefined);

function save(next: Activity[]) {
  publish(next);
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}

/** The activities in the top bar, plus pin/unpin. Pinning is refused while the bar is full. */
export function usePinnedActivities() {
  const list = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => pinned,
    () => pinned,
  );
  return {
    pinned: list,
    full: list.length >= PIN_LIMIT,
    unpin: (name: Activity) => save(list.filter((x) => x !== name)),
    pin: (name: Activity) => {
      if (list.length < PIN_LIMIT && !list.includes(name)) save([...list, name]);
    },
  };
}
