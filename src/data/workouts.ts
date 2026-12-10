import AsyncStorage from '@react-native-async-storage/async-storage';
import { matchOption, migrateActivity } from '@/timer/presets';
import type { Block, Workout } from '@/workout/types';

// Versioned envelope so a later schema can migrate instead of guessing.
const KEY = 'fitloot.workouts';
const VERSION = 1;

async function readAll(): Promise<Workout[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  const data = JSON.parse(raw) as { version?: unknown; workouts?: unknown };
  if (data.version !== VERSION || !Array.isArray(data.workouts)) {
    throw new Error('Saved workouts are in a format this version cannot read.');
  }
  return (data.workouts as Workout[]).map((w) => ({ ...w, blocks: w.blocks.map(upgradeBlock) }));
}

/** Blocks saved before activities existed named Tabata/HIIT directly and had no option. */
function upgradeBlock(block: Block): Block {
  if (block.kind !== 'interval' || block.option !== undefined) return block;
  const preset = migrateActivity(block.preset);
  return { ...block, preset, option: preset ? matchOption(preset, block.timer) : null };
}

function writeAll(workouts: Workout[]) {
  return AsyncStorage.setItem(KEY, JSON.stringify({ version: VERSION, workouts }));
}

// Autosave fires on every edit; run writes one at a time so none overwrites a newer one.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

export async function listWorkouts() {
  return (await readAll()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getWorkout(id: string) {
  return (await readAll()).find((workout) => workout.id === id) ?? null;
}

export function saveWorkout(workout: Workout) {
  return serial(async () => {
    const all = await readAll();
    const next = { ...workout, updatedAt: Date.now() };
    const index = all.findIndex((item) => item.id === workout.id);
    if (index < 0) all.push(next);
    else all[index] = next;
    await writeAll(all);
  });
}

/** Adds several new workouts in one write, so an import saves all of them or none. */
export function addWorkouts(workouts: Workout[]) {
  return serial(async () => {
    const now = Date.now();
    await writeAll([...(await readAll()), ...workouts.map((w) => ({ ...w, updatedAt: now }))]);
  });
}

export function removeWorkout(id: string) {
  return serial(async () => writeAll((await readAll()).filter((workout) => workout.id !== id)));
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}
