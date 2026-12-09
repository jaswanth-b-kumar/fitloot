import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Choice } from '@/components/Choice';
import { Icon, IconButton } from '@/components/Icon';
import { BELL_ASPECT, KettlebellClock } from '@/components/KettlebellClock';
import { StartButton } from '@/components/StartButton';
import { useCueSettings } from '@/data/settings';
import { errorMessage, getWorkout } from '@/data/workouts';
import { useIsClient } from '@/hooks/useIsClient';
import { font, radius, size, space, timerSize, makeStyles, usePalette } from '@/theme';
import { coachLine } from '@/timer/coach';
import { intervalPhases, phasesSeconds, type Phase } from '@/timer/phases';
import { activities, configFor, isActivity } from '@/timer/presets';
import { clock } from '@/timer/total';
import { useCues } from '@/timer/useCues';
import { useRun } from '@/timer/useRun';
import { workoutPhases } from '@/workout/phases';

function numberParam(raw: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(raw);
  return (typeof raw === 'string' || typeof raw === 'number') &&
    Number.isSafeInteger(n) &&
    n >= min &&
    n <= max
    ? n
    : fallback;
}
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Loads what to run (a saved workout or the quick-timer params), then hands it to Run. */
export default function Player() {
  const s = useStyles();
  const p = useLocalSearchParams();
  if (!useIsClient()) return <SafeAreaView style={s.screen} />;
  const workoutId = typeof p.workout === 'string' ? p.workout : null;
  if (workoutId) return <SavedPlayer key={workoutId} workoutId={workoutId} />;

  const activity = isActivity(p.activity) ? p.activity : 'HIIT';
  const base = configFor(activity);
  const loaded = {
    title: activity,
    phases: intervalPhases(
      {
        work: numberParam(p.work, base.work, 5),
        rest: numberParam(p.rest, base.rest, 0),
        rounds: numberParam(p.rounds, base.rounds, 1, 99),
        warmupSeconds: numberParam(p.warmupSeconds, base.warmupSeconds, 1),
        warmup: p.warmup === undefined ? base.warmup : String(p.warmup) === 'true',
        finalRest: String(p.finalRest) === 'true',
        finalRestSeconds: numberParam(p.finalRestSeconds, base.rest, 0),
      },
      activities[activity].action,
    ),
  };
  return <PlayerContent loaded={loaded} />;
}

type Session = { title: string; phases: Phase[] };

function SavedPlayer({ workoutId }: { workoutId: string }) {
  const [loaded, setLoaded] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getWorkout(workoutId).then(
      (workout) => {
        if (!active) return;
        if (workout) setLoaded({ title: workout.name, phases: workoutPhases(workout) });
        else setError('This workout no longer exists.');
      },
      (e) => {
        if (active) setError(errorMessage(e));
      },
    );
    return () => {
      active = false;
    };
  }, [workoutId]);

  return <PlayerContent loaded={loaded} error={error} />;
}

function PlayerContent({ loaded, error }: { loaded: Session | null; error?: string | null }) {
  const c = usePalette();
  const s = useStyles();
  if (error || (loaded && loaded.phases.length === 0))
    return (
      <SafeAreaView style={s.center}>
        <Text style={s.message}>{error ?? 'This workout has no steps yet.'}</Text>
        <IconButton icon="back" label="Back" color={c.text} onPress={close} />
      </SafeAreaView>
    );
  if (!loaded) return <SafeAreaView style={s.screen} />;
  return <Run title={loaded.title} phases={loaded.phases} />;
}

const phaseName = { prepare: 'Get ready', work: 'Work', rest: 'Rest' } as const;

/** The coach's speech bubble; pops in whenever the line changes. */
function Bubble({ text, tone }: { text: string; tone: string }) {
  const s = useStyles();
  const [pop] = useState(() => new Animated.Value(1));
  useEffect(() => {
    pop.setValue(0.82);
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 160, useNativeDriver: false }).start();
  }, [text, pop]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[s.bubble, { borderColor: tone, transform: [{ scale: pop }] }]}
    >
      <Text style={s.bubbleText}>{text}</Text>
      <View style={[s.tail, { borderTopColor: tone }]} />
    </Animated.View>
  );
}

let screenLockId = 0;

/** Keeps the screen on during a run. Failures are ignored: on web the wake lock may be refused or not yet active. */
function useScreenOn() {
  useEffect(() => {
    const tag = `fitloot-player-${++screenLockId}`;
    const activation = activateKeepAwakeAsync(tag).catch(() => undefined);
    return () => {
      void activation.then(() => deactivateKeepAwake(tag)).catch(() => undefined);
    };
  }, []);
}

function Run({ title, phases }: { title: string; phases: Phase[] }) {
  const c = usePalette();
  const s = useStyles();
  useScreenOn();
  const run = useRun(phases);
  const [settings, setSettings, ready] = useCueSettings();
  const { width, height } = useWindowDimensions();
  const [confirmRestart, setConfirmRestart] = useState(false);
  const { phase, remaining, paused } = run;
  const second = remaining === null ? null : Math.ceil(remaining);
  useCues({ index: run.step, kind: phase.kind, second, done: run.done, paused, settings, ready });
  const bell = Math.min(
    width - 2 * space.md,
    (height * 0.36) / BELL_ASPECT,
    width >= timerSize.tablet ? timerSize.bellTablet : timerSize.bell,
  );

  if (run.done) {
    return (
      <SafeAreaView style={s.center}>
        <Bubble text="You crushed it! 💪" tone={c.done} />
        <KettlebellClock size={bell} mode="done" />
        <Text accessibilityRole="header" style={s.doneTitle}>
          Workout complete
        </Text>
        <Text style={s.message}>
          {title} · {clock(phasesSeconds(phases))} ·{' '}
          {phases.filter((p) => p.kind === 'work').length} work sets
        </Text>
        <View style={s.row}>
          <Pressable
            accessibilityRole="button"
            onPress={close}
            style={({ pressed }) => [s.pill, pressed && s.pressed]}
          >
            <Text style={s.pillText}>Close</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={run.restart}
            style={({ pressed }) => [s.pill, pressed && s.pressed]}
          >
            <Text style={s.pillText}>Go again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const timed = remaining !== null;
  const color = c[phase.kind];
  const nextName = run.next ? run.next.label.split(' · ')[0] : null;
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.frame}>
        <View style={s.top}>
          <IconButton icon="close" label="End workout" color={c.text} onPress={close} />
          <View style={s.titleBox}>
            <Text numberOfLines={1} style={s.title}>
              {title}
            </Text>
            <Text style={s.meta}>
              Step {run.index + 1} of {phases.length} · {clock(Math.ceil(run.totalLeft))} left
            </Text>
          </View>
          <IconButton
            icon="restart"
            label={confirmRestart ? 'Confirm restart' : 'Restart workout'}
            color={confirmRestart ? c.danger : c.textMuted}
            onPress={() => {
              if (confirmRestart) {
                run.restart();
                setConfirmRestart(false);
              } else setConfirmRestart(true);
            }}
          />
        </View>
        {confirmRestart && <Text style={s.confirm}>Tap restart again to start over</Text>}
        <View style={s.switches}>
          <Choice
            kind="toggle"
            label="Sound"
            selected={settings.sound}
            onPress={() => setSettings({ sound: !settings.sound })}
          />
          {settings.sound && (
            <Choice
              kind="toggle"
              label="Ticks"
              selected={settings.ticks}
              onPress={() => setSettings({ ticks: !settings.ticks })}
            />
          )}
          <Choice
            kind="toggle"
            label="Vibration"
            selected={settings.vibration}
            onPress={() => setSettings({ vibration: !settings.vibration })}
          />
        </View>

        <View style={s.stage}>
          <View style={s.phaseRow}>
            <View style={[s.chip, { backgroundColor: color }]}>
              <Text
                style={[
                  s.chipText,
                  {
                    color:
                      phase.kind === 'work'
                        ? c.onWork
                        : phase.kind === 'rest'
                          ? c.onRest
                          : c.onPrepare,
                  },
                ]}
              >
                {phaseName[phase.kind]}
              </Text>
            </View>
            <Text numberOfLines={1} style={s.label}>
              {phase.label}
            </Text>
          </View>
          <Text
            accessibilityRole="timer"
            style={[s.count, { color: timed && second !== null && second <= 3 ? color : c.text }]}
          >
            {timed ? clock(second ?? 0) : `${phase.label.split(' · ')[2] ?? 'Set'}`}
          </Text>
          <Bubble
            text={paused ? 'Paused — I’ll wait for you.' : coachLine(phase, remaining, run.next)}
            tone={color}
          />
          <KettlebellClock
            size={bell}
            mode={phase.kind}
            remaining={remaining}
            phaseSeconds={run.stepSeconds}
            paused={paused}
          />
          <Text style={s.next}>{nextName ? `Next: ${nextName}` : 'Last step'}</Text>
        </View>

        <View style={s.extras}>
          {timed && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add 10 seconds to this step"
              onPress={() => run.extend(10)}
              style={({ pressed }) => [s.redo, pressed && s.pressed]}
            >
              <Icon name="plus" color={c.accent} size={16} />
              <Text style={s.redoText}>10s</Text>
            </Pressable>
          )}
          {run.previousExercise && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Redo previous exercise: ${run.previousExercise.name}`}
              onPress={run.previousExercise.go}
              style={({ pressed }) => [s.redo, pressed && s.pressed]}
            >
              <Icon name="previous" color={c.accent} size={16} />
              <Text numberOfLines={1} style={s.redoText}>
                Redo {run.previousExercise.name}
              </Text>
            </Pressable>
          )}
        </View>
        <View style={s.controls}>
          <View style={s.side}>
            {run.previousSet && (
              <IconButton
                icon="previous"
                label={
                  phase.kind === 'work' && timed
                    ? 'Restart this set, or go to the previous set'
                    : 'Go back to the previous set'
                }
                color={c.textMuted}
                onPress={run.previousSet}
              />
            )}
            <Text style={s.sideLabel}>{run.previousSet ? 'Back' : ' '}</Text>
          </View>
          {timed ? (
            paused ? (
              <StartButton label="Resume" onPress={run.resume} />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pause"
                onPress={run.pause}
                style={({ pressed }) => [s.big, pressed && s.pressed]}
              >
                <Icon name="pause" color={c.accent} size={34} />
              </Pressable>
            )
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set done"
              onPress={run.skip}
              style={({ pressed }) => [s.done, pressed && s.pressed]}
            >
              <Icon name="check" color={c.onAccent} size={26} />
              <Text style={s.doneText}>Done</Text>
            </Pressable>
          )}
          <View style={s.side}>
            {timed && (
              <IconButton
                icon="skip"
                label="Skip to next step"
                color={c.textMuted}
                onPress={run.skip}
              />
            )}
            <Text style={s.sideLabel}>{timed ? 'Skip' : ' '}</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    frame: {
      flex: 1,
      width: '100%',
      maxWidth: timerSize.tabletCap,
      alignSelf: 'center',
      padding: space.md,
    },
    center: {
      flex: 1,
      backgroundColor: c.bg,
      alignItems: 'center',
      justifyContent: 'center',
      padding: space.lg,
      gap: space.md,
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    titleBox: { flex: 1, alignItems: 'center' },
    title: { fontFamily: font.heading, fontSize: 22, color: c.text },
    meta: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
    confirm: { textAlign: 'right', fontFamily: font.semi, fontSize: size.caption, color: c.danger },
    switches: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: space.sm,
      marginTop: space.sm,
    },
    stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    phaseRow: { alignItems: 'center', gap: 4 },
    chip: { paddingHorizontal: space.lg, paddingVertical: 4, borderRadius: radius.pill },
    chipText: {
      fontFamily: font.extraItalic,
      fontSize: 15,
      letterSpacing: 2,
      textTransform: 'uppercase',
    },
    label: { fontFamily: font.semi, fontSize: 14, color: c.textMuted },
    count: { fontFamily: font.heading, fontSize: 88, lineHeight: 92, marginTop: 2 },
    bubble: {
      maxWidth: '86%',
      marginBottom: -4,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: 18,
      borderWidth: 2,
      backgroundColor: c.bg,
      boxShadow: c.raised,
      zIndex: 2,
    },
    bubbleText: { textAlign: 'center', fontFamily: font.heading, fontSize: 20, color: c.text },
    tail: {
      position: 'absolute',
      bottom: -10,
      alignSelf: 'center',
      width: 0,
      height: 0,
      borderLeftWidth: 9,
      borderRightWidth: 9,
      borderTopWidth: 10,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
    },
    next: { fontFamily: font.semi, fontSize: size.tab, color: c.textMuted, marginTop: -4 },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xl,
      paddingBottom: space.sm,
    },
    side: { width: timerSize.target + space.md, alignItems: 'center', gap: 2 },
    sideLabel: { fontFamily: font.semi, fontSize: 11, color: c.textMuted },
    extras: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
    redo: {
      flexDirection: 'row',
      alignSelf: 'center',
      alignItems: 'center',
      gap: space.xs,
      maxWidth: '90%',
      minHeight: timerSize.chip,
      paddingHorizontal: space.md,
      marginBottom: space.sm,
      borderRadius: radius.pill,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    redoText: { fontFamily: font.bold, fontSize: 13, color: c.accent },
    big: {
      width: timerSize.start,
      height: timerSize.start,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    done: {
      flexDirection: 'row',
      gap: space.sm,
      height: timerSize.start,
      paddingHorizontal: space.xl,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.accent,
      boxShadow: c.glow,
    },
    doneText: { fontFamily: font.bold, fontSize: 20, color: c.onAccent },
    pressed: { backgroundColor: c.surface, boxShadow: c.inset },
    doneTitle: { fontFamily: font.heading, fontSize: size.heading, color: c.text },
    message: { textAlign: 'center', fontFamily: font.semi, fontSize: size.tab, color: c.textMuted },
    row: { flexDirection: 'row', gap: space.md },
    pill: {
      minHeight: timerSize.target,
      paddingHorizontal: space.xl,
      justifyContent: 'center',
      borderRadius: radius.pill,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    pillText: { fontFamily: font.bold, fontSize: 16, color: c.accent },
  }),
);
