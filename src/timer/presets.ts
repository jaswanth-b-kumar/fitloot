import type { TimerConfig } from './types';

/** One ready-made interval pattern for an activity, e.g. Tabata 20/10 × 8. */
export interface IntervalOption {
  name: string;
  work: number;
  rest: number;
  rounds: number;
}
interface ActivityDef {
  /** What a work interval is called while it runs ("Run · round 2 of 8"). */
  action: string;
  warmupSeconds: number;
  options: readonly IntervalOption[];
}

const o = (name: string, work: number, rest: number, rounds: number): IntervalOption => ({
  name,
  work,
  rest,
  rounds,
});

export const activities = {
  HIIT: {
    action: 'Work',
    warmupSeconds: 10,
    options: [
      o('Tabata', 20, 10, 8),
      o('40/20', 40, 20, 10),
      o('30/15', 30, 15, 10),
      o('45/15', 45, 15, 10),
    ],
  },
  Running: {
    action: 'Run',
    warmupSeconds: 10,
    options: [
      o('Run/walk', 60, 90, 8),
      o('Sprints', 30, 90, 8),
      o('Hills', 60, 120, 6),
      o('Tempo', 300, 120, 4),
    ],
  },
  Cycling: {
    action: 'Ride',
    warmupSeconds: 10,
    options: [o('Sprints', 20, 40, 8), o('Power', 30, 30, 10), o('Climbs', 240, 120, 5)],
  },
  Rowing: {
    action: 'Row',
    warmupSeconds: 10,
    options: [o('Sprints', 20, 40, 10), o('1 min', 60, 60, 8), o('2 min', 120, 120, 5)],
  },
  'Jump rope': {
    action: 'Skip',
    warmupSeconds: 10,
    options: [o('30/30', 30, 30, 10), o('Tabata', 20, 10, 8), o('Endurance', 60, 30, 8)],
  },
  Boxing: {
    action: 'Round',
    warmupSeconds: 15,
    options: [o('Pro', 180, 60, 12), o('Amateur', 180, 60, 3), o('Bag work', 120, 60, 6)],
  },
  EMOM: {
    action: 'Minute',
    warmupSeconds: 10,
    options: [o('10 min', 60, 0, 10), o('12 min', 60, 0, 12), o('20 min', 60, 0, 20)],
  },
} as const satisfies Record<string, ActivityDef>;

export type Activity = keyof typeof activities;
export const activityNames = Object.keys(activities) as Activity[];

export function isActivity(value: unknown): value is Activity {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(activities, value);
}

/** Timer settings for an activity's option (first option by default). Warm-up on, no rest after the last round. */
export function configFor(activity: Activity, option = 0): TimerConfig {
  const a = activities[activity];
  const { work, rest, rounds } = a.options[option] ?? a.options[0];
  return {
    work,
    rest,
    rounds,
    warmup: true,
    warmupSeconds: a.warmupSeconds,
    finalRest: false,
    finalRestSeconds: 0,
  };
}

/** Index of the option these settings match exactly, or null if they were customised. */
export function matchOption(activity: Activity, t: Pick<TimerConfig, 'work' | 'rest' | 'rounds'>) {
  const i = activities[activity].options.findIndex(
    (x) => x.work === t.work && x.rest === t.rest && x.rounds === t.rounds,
  );
  return i < 0 ? null : i;
}

/** Saved data from before HIIT and Tabata merged used 'Tabata' as an activity. */
export function migrateActivity(value: unknown): Activity | null {
  if (value === 'Tabata') return 'HIIT';
  return isActivity(value) ? value : null;
}
