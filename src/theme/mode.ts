import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';
import { palettes, type Palette } from './palettes';

/** What the user picked: follow the phone, or force one look. */
export type ThemeMode = 'system' | 'light' | 'dark';
export type Scheme = keyof typeof palettes;
const KEY = 'fitloot.themeMode';
const MODES: ThemeMode[] = ['system', 'light', 'dark'];

let mode: ThemeMode = 'system';
let ready = false;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

void AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (MODES.includes(raw as ThemeMode)) mode = raw as ThemeMode;
  })
  .catch(() => undefined)
  .finally(() => {
    ready = true;
    publish();
  });

/** False until the saved choice is read, so the splash can wait instead of flashing a theme. */
export function useThemeReady() {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => true,
  );
}

/** The saved choice and a setter that persists it. */
export function useThemeMode() {
  const current = useSyncExternalStore(
    subscribe,
    () => mode,
    () => mode,
  );
  return {
    mode: current,
    setMode(next: ThemeMode) {
      mode = next;
      publish();
      void AsyncStorage.setItem(KEY, next).catch(() => undefined);
    },
  };
}

/** Light or dark right now: the user's choice, or the phone's when they chose "system". */
export function useScheme(): Scheme {
  const system = useColorScheme();
  const { mode: chosen } = useThemeMode();
  return chosen === 'system' ? (system === 'dark' ? 'dark' : 'light') : chosen;
}

export function usePalette(): Palette {
  return palettes[useScheme()];
}

/**
 * Styles for both palettes, built once up front; the hook returns the current one. Write the
 * factory as \`(c) => StyleSheet.create({ ... })\` with \`c\` the palette.
 */
export function makeStyles<T>(factory: (c: Palette) => T) {
  const built = { light: factory(palettes.light), dark: factory(palettes.dark) };
  return function useStyles(): T {
    return built[useScheme()];
  };
}
