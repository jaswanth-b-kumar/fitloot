import { randomUUID } from 'expo-crypto';
import { activities, activityNames, configFor, type Activity } from '@/timer/presets';
import { inWorkout } from './blocks';
import type { Block, Workout } from './types';

/** One spreadsheet row: header → cell text, as SheetJS gives it. */
export type Row = Record<string, unknown>;

export interface SheetImport {
  workouts: Workout[];
  /** Rows skipped or values defaulted, with the reason, e.g. "Leg day, row 4: unknown block "Yoga"". */
  problems: string[];
}

/** Columns of the template, in order. Matching on import ignores case, spaces and punctuation. */
export const COLUMNS = [
  'Workout',
  'Block',
  'Name',
  'Duration',
  'Work',
  'Rest',
  'Rounds',
  'Sets',
  'Reps',
  'Set rest',
] as const;
type Column = (typeof COLUMNS)[number];

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIASES: Record<string, Column> = {
  workout: 'Workout',
  workoutname: 'Workout',
  block: 'Block',
  type: 'Block',
  blocktype: 'Block',
  name: 'Name',
  exercise: 'Name',
  activity: 'Name',
  duration: 'Duration',
  time: 'Duration',
  length: 'Duration',
  work: 'Work',
  rest: 'Rest',
  rounds: 'Rounds',
  sets: 'Sets',
  reps: 'Reps',
  setrest: 'Set rest',
  restbetweensets: 'Set rest',
};

export const MAX_ROWS = 1000;
const MAX = { seconds: 5999, rounds: 99, sets: 99, reps: 999 };

const activityByKey = new Map<string, Activity>(activityNames.map((a) => [key(a), a]));
// Interval option names (Tabata, 40/20, ...) also pick their activity and timings.
const optionByKey = new Map<string, { activity: Activity; option: number }>();
for (const a of activityNames)
  activities[a].options.forEach((o, option) => {
    if (!optionByKey.has(key(o.name))) optionByKey.set(key(o.name), { activity: a, option });
  });

/**
 * Seconds from what people type in a timer sheet: "90", "1:30" (m:ss), "1:02:30" (h:mm:ss),
 * "90s", "5m", "5 min", "2m30s". Excel shows a typed 1:30 as "1:30", so m:ss wins over h:mm.
 */
export function parseSeconds(value: unknown): number | null {
  const s = String(value ?? '')
    .trim()
    .toLowerCase();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s));
  const colon = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colon) {
    const [a, b, c] = [colon[1], colon[2], colon[3]].map(Number);
    return colon[3] === undefined ? a * 60 + b : a * 3600 + b * 60 + c;
  }
  const units = s.match(
    /^(?:(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?))?\s*(?:(\d+(?:\.\d+)?)\s*(?:m|min|mins|minutes?))?\s*(?:(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?))?$/,
  );
  if (units && (units[1] || units[2] || units[3]))
    return Math.round(
      Number(units[1] ?? 0) * 3600 + Number(units[2] ?? 0) * 60 + Number(units[3] ?? 0),
    );
  return null;
}

function parseCount(value: unknown): number | null {
  const s = String(value ?? '').trim();
  return /^\d+$/.test(s) ? Number(s) : null;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

type Kind = 'warmup' | 'cooldown' | 'interval' | 'strength';
function kindOf(block: string): { kind: Kind; activity?: Activity; option?: number } | null {
  const k = key(block);
  if (['warmup', 'warm'].includes(k)) return { kind: 'warmup' };
  if (['cooldown', 'cool', 'stretch'].includes(k)) return { kind: 'cooldown' };
  if (['intervals', 'interval', 'timer'].includes(k)) return { kind: 'interval' };
  if (['strength', 'sets', 'lift', 'exercise'].includes(k)) return { kind: 'strength' };
  const activity = activityByKey.get(k);
  if (activity) return { kind: 'interval', activity };
  const option = optionByKey.get(k);
  if (option) return { kind: 'interval', ...option };
  return null;
}

/**
 * Turns rows into workouts. Rows sharing a Workout name form one workout (a blank Workout cell
 * continues the one above; without the column, the whole sheet is one workout named `fallback`).
 * Missing timings fall back to the activity's first option or sensible defaults.
 */
export function rowsToWorkouts(rows: Row[], fallback: string): SheetImport {
  const problems: string[] = [];
  const order: string[] = [];
  const byName = new Map<string, Block[]>();
  let current = fallback;

  rows.slice(0, MAX_ROWS).forEach((raw, i) => {
    const row = new Map<Column, string>();
    for (const [header, value] of Object.entries(raw)) {
      const column = ALIASES[key(header)];
      const text = String(value ?? '').trim();
      if (column && text && !row.has(column)) row.set(column, text);
    }
    if (row.size === 0) return;
    if (row.get('Workout')) current = row.get('Workout')!;
    // SheetJS skips blank rows, so take the real row from its hidden zero-based __rowNum__.
    const rowNum = (raw as { __rowNum__?: unknown }).__rowNum__;
    const where = `${current}, row ${typeof rowNum === 'number' ? rowNum + 1 : i + 2}`;
    const fit = (c: Column, n: number, min: number, max: number) => {
      const v = clamp(n, min, max);
      if (v !== n) problems.push(`${where}: ${c} "${row.get(c)}" is out of range, used ${v}`);
      return v;
    };
    const blockText = row.get('Block') ?? '';
    const type = kindOf(blockText) ?? (blockText ? null : kindOf(row.get('Name') ?? ''));
    if (!type) {
      problems.push(
        blockText ? `${where}: unknown block "${blockText}"` : `${where}: no Block given`,
      );
      return;
    }
    const time = (c: Column, min: number) => {
      const t = row.has(c) ? parseSeconds(row.get(c)) : null;
      if (row.has(c) && t === null)
        problems.push(`${where}: couldn't read ${c} "${row.get(c)}", used the default`);
      return t === null ? null : fit(c, t, min, MAX.seconds);
    };
    const count = (c: Column, max: number) => {
      const n = row.has(c) ? parseCount(row.get(c)) : null;
      if (row.has(c) && n === null)
        problems.push(`${where}: couldn't read ${c} "${row.get(c)}", used the default`);
      return n === null ? null : fit(c, n, 1, max);
    };
    const id = randomUUID();
    let block: Block;
    switch (type.kind) {
      case 'warmup':
      case 'cooldown':
        block = { id, kind: type.kind, seconds: time('Duration', 5) ?? 300 };
        break;
      case 'strength':
        block = {
          id,
          kind: 'strength',
          exercise: row.get('Name') ?? '',
          sets: count('Sets', MAX.sets) ?? 3,
          reps: count('Reps', MAX.reps) ?? 10,
          rest: time('Set rest', 0) ?? time('Rest', 0) ?? 90,
        };
        break;
      case 'interval': {
        const named = type.activity
          ? type
          : (optionByKey.get(key(row.get('Name') ?? '')) ??
            (activityByKey.has(key(row.get('Name') ?? ''))
              ? { activity: activityByKey.get(key(row.get('Name') ?? ''))! }
              : null));
        const preset = named?.activity ?? 'HIIT';
        const option = named && 'option' in named ? (named.option ?? 0) : 0;
        const base = inWorkout(configFor(preset, option));
        const work = time('Work', 5);
        const rest = time('Rest', 0);
        const rounds = count('Rounds', MAX.rounds);
        const edited = work !== null || rest !== null || rounds !== null;
        block = {
          id,
          kind: 'interval',
          preset,
          option: edited ? null : option,
          timer: {
            ...base,
            work: work ?? base.work,
            rest: rest ?? base.rest,
            rounds: rounds ?? base.rounds,
          },
          sets: count('Sets', MAX.sets) ?? 1,
          setRest: time('Set rest', 0) ?? 60,
        };
        break;
      }
    }
    if (!byName.has(current)) {
      byName.set(current, []);
      order.push(current);
    }
    byName.get(current)!.push(block);
  });
  if (rows.length > MAX_ROWS) problems.push(`Only the first ${MAX_ROWS} rows were read`);

  const workouts = order.map((name) => ({
    id: randomUUID(),
    name: name.slice(0, 60),
    blocks: byName.get(name)!,
    updatedAt: Date.now(),
  }));
  return { workouts, problems };
}

/** Example rows for the template: one workout using every block type. */
export const TEMPLATE_ROWS: (string | number)[][] = [
  [...COLUMNS],
  ['Leg day', 'Warm-up', '', '5:00'],
  ['Leg day', 'Intervals', 'Tabata', '', '0:20', '0:10', 8, 2, '', '1:00'],
  ['Leg day', 'Strength', 'Squats', '', '', '', '', 4, 10, '1:30'],
  ['Leg day', 'Strength', 'Lunges', '', '', '', '', 3, 12, '1:00'],
  ['Leg day', 'Cool-down', '', '5:00'],
  ['Morning run', 'Running', '', '', '3:00', '1:00', 6],
];

export const TEMPLATE_HELP: string[][] = [
  ['Column', 'What to put in it'],
  ['Workout', 'Workout name. Rows with the same name become one workout.'],
  ['Block', 'Warm-up, Intervals, Strength or Cool-down, or an activity: HIIT, Running, EMOM…'],
  ['Name', 'Strength: the exercise. Intervals: an activity or option, e.g. Tabata or 40/20.'],
  ['Duration', 'Warm-up and cool-down length, e.g. 5:00 or 5 min.'],
  ['Work / Rest / Rounds', 'Intervals: work and rest per round (1:30 = 1 min 30 s), rounds.'],
  ['Sets', 'Strength: sets. Intervals: how many times to repeat the whole block.'],
  ['Reps', 'Strength: reps per set.'],
  ['Set rest', 'Rest between sets.'],
];
