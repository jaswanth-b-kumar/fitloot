import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export interface CueSettings {
  sound: boolean;
  ticks: boolean;
  vibration: boolean;
}
const KEY = 'fitloot.settings';
const DEFAULTS: CueSettings = { sound: true, ticks: true, vibration: true };

/** Player cue switches, remembered on the device. Reads that fail fall back to defaults. */
export function useCueSettings() {
  const [settings, setSettings] = useState<CueSettings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setSettings({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<CueSettings>) });
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);
  function update(patch: Partial<CueSettings>) {
    setSettings((current) => {
      const next = { ...current, ...patch };
      void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }
  return [settings, update, ready] as const;
}
